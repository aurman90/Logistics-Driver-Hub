import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { randomUUID } from "crypto";

declare module "express-session" {
  interface SessionData {
    driverOtpPhoneNumber?: string;
    driverOtpCode?: string;
  }
}

import { api } from "@shared/routes";
import type { AdminRole } from "@shared/models/auth";
import { storage } from "./storage";
import { registerAuthRoutes, setupAuth } from "./replit_integrations/auth";

import { sendTripSavedMessages, sendFuelRecordMessages } from "./services/whatsapp";
import { notifyNewTrip } from "./services/notifications";
import { sendSms, sendWhatsApp, sendVerifyOtp, checkVerifyOtp, isVerifyConfigured } from "./services/twilio";
import { generateAndSendDailySummary } from "./services/dailySummary";

const DRIVER_SESSION_COOKIE = "driver_session_token";

function getDriverIdFromReq(req: any): number | undefined {
  return req.driverSessionDriverId as number | undefined;
}

const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: ["manage_roles", "manage_drivers", "manage_templates", "view_logs", "view_activity", "view_notifications", "view_earnings", "manage_vehicles", "approve_trips", "view_reports"],
  supervisor: ["manage_drivers", "manage_templates", "view_logs", "view_activity", "view_notifications", "view_earnings", "approve_trips", "view_reports"],
  accountant: ["view_logs", "view_activity", "view_notifications", "view_earnings", "view_reports"],
};

function hasPermission(role: string | null | undefined, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role ?? "supervisor"] ?? ROLE_PERMISSIONS["supervisor"];
  return perms.includes(permission);
}

async function logActivity(
  actorType: "admin" | "driver" | "system",
  actorId: string | undefined,
  actorName: string | undefined,
  action: string,
  resourceType?: string,
  resourceId?: string,
  details?: string,
) {
  try {
    await storage.addActivityLog({ actorType, actorId, actorName, action, resourceType, resourceId, details });
  } catch (err) {
    console.error("[ActivityLog] Failed to log:", err);
  }
}

function getAdminInfo(req: any): { id: string; name: string; role: string } {
  const sub = req.user?.claims?.sub ?? "";
  const name = req.user?.claims?.first_name
    ? `${req.user.claims.first_name} ${req.user.claims.last_name ?? ""}`.trim()
    : req.user?.claims?.email ?? "Admin";
  const role = req.user?.adminRole ?? "supervisor";
  return { id: sub, name, role };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Seed core data once on startup
  await storage.seedIfEmpty();

  // Ensure the primary admin account has super_admin role
  await storage.ensureSuperAdmin("aurman90@gmail.com");

  // --------------------------------------------
  // DRIVER OTP (VIA TWILIO VERIFY API — SMS PRIMARY, WHATSAPP FALLBACK)
  // --------------------------------------------
  app.post(api.driver.requestOtp.path, async (req, res) => {
    try {
      api.driver.requestOtp.input.parse(req.body);
      const phone = req.body.phoneNumber;

      req.session.driverOtpPhoneNumber = phone;

      if (isVerifyConfigured()) {
        const smsResult = await sendVerifyOtp(phone, "sms");
        if (smsResult.success) {
          console.log("[OTP] Verify SMS sent successfully to", phone);
          return res.json({ ok: true });
        }
        console.warn("[OTP] Verify SMS failed, trying WhatsApp:", smsResult.error);
        const waResult = await sendVerifyOtp(phone, "whatsapp");
        if (waResult.success) {
          console.log("[OTP] Verify WhatsApp sent successfully to", phone);
          return res.json({ ok: true });
        }
        console.error("[OTP] Verify failed on both channels:", waResult.error);
        return res.status(400).json({
          message: "تعذر إرسال رمز التحقق. تأكد من صحة رقم الهاتف.",
        });
      }

      console.warn("[OTP] Twilio Verify not configured, falling back to direct messaging");
      const code = String(Math.floor(100000 + Math.random() * 900000));
      req.session.driverOtpCode = code;
      const otpMessage = `رمز التحقق الخاص بك في Homais: ${code}`;

      const smsResult = await sendSms(phone, otpMessage);
      if (smsResult.success) return res.json({ ok: true });

      console.warn("[OTP] SMS failed, trying WhatsApp fallback:", smsResult.error);
      const waResult = await sendWhatsApp(phone, otpMessage);
      if (waResult.success) return res.json({ ok: true });

      console.error("[OTP] Both SMS and WhatsApp failed:", waResult.error);
      return res.status(400).json({
        message: "تعذر إرسال رمز التحقق. تأكد من صحة رقم الهاتف.",
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.post(api.driver.verifyOtp.path, async (req, res) => {
    try {
      const input = api.driver.verifyOtp.input.parse(req.body);

      let verified = false;

      if (isVerifyConfigured()) {
        const result = await checkVerifyOtp(input.phoneNumber, input.code);
        verified = result.success;
      } else {
        const expectedPhone = req.session.driverOtpPhoneNumber;
        const expectedCode = req.session.driverOtpCode;
        verified = expectedPhone === input.phoneNumber && expectedCode === input.code;
      }

      if (!verified) {
        return res.json({ ok: false });
      }

      const driver = await storage.getOrCreateDriverByPhone(input.phoneNumber);
      const sessionToken = randomUUID();
      await storage.createDriverSession(driver.id, sessionToken);

      res.cookie(DRIVER_SESSION_COOKIE, sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });

      return res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  // Driver logout
  app.post(api.driver.logout.path, async (req: any, res) => {
    const token = req.cookies?.[DRIVER_SESSION_COOKIE];
    if (token) {
      await storage.deactivateDriverSession(token);
    }
    res.clearCookie(DRIVER_SESSION_COOKIE, { path: "/" });
    return res.json({ ok: true });
  });

  // Driver auth guard — validates session_token cookie against DB
  async function requireDriver(req: any, res: any, next: any) {
    const token = req.cookies?.[DRIVER_SESSION_COOKIE];
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const session = await storage.getDriverSessionByToken(token);
    if (!session || !session.isActive) {
      res.clearCookie(DRIVER_SESSION_COOKIE, { path: "/" });
      return res.status(401).json({ message: "Unauthorized" });
    }
    req.driverSessionDriverId = session.driverId;
    next();
  }

  // --------------------------------------------
  // DRIVER ME
  // --------------------------------------------
  app.get(api.driver.me.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const driver = await storage.getDriverById(driverId);
    res.json(driver ?? null);
  });

  // --------------------------------------------
  // DRIVER TRIPS
  // --------------------------------------------
  app.get(api.driver.trips.listMine.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const input = api.driver.trips.listMine.input?.parse(req.query);
    const limit = input?.limit ?? 50;
    const cursor = input?.cursor;

    const list = await storage.listTripsForDriver(driverId, limit, cursor);
    res.json(list);
  });

  app.post(api.driver.trips.create.path, requireDriver, async (req: any, res) => {
    try {
      const driverId = getDriverIdFromReq(req)!;
      const input = api.driver.trips.create.input.parse(req.body);

      const created = await storage.createTripForDriver(driverId, {
        ...input,
        status: "pending",
        reviewedBy: undefined,
        reviewedAt: undefined,
      } as any);
      const driver = await storage.getDriverById(driverId);

      if (driver) {
        await notifyNewTrip({ trip: created, driver });
        await sendTripSavedMessages({
          trip: created,
          driver,
          notifyCustomer: Boolean(created.customerPhoneNumber),
          adminPhoneNumber: process.env.ADMIN_PHONE_NUMBER,
        });
        await logActivity("driver", String(driverId), driver.fullName, "create_trip", "trip", String(created.id), `فاتورة: ${created.invoiceNumber}`);
      }

      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.get(api.driver.trips.earningsSummary.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const input = api.driver.trips.earningsSummary.input?.parse(req.query);
    const summary = await storage.getEarningsSummary(driverId, input?.fromDate, input?.toDate);
    res.json(summary);
  });

  // --------------------------------------------
  // DRIVER FUEL RECORDS
  // --------------------------------------------
  app.get(api.driver.fuel.listMine.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const input = api.driver.fuel.listMine.input?.parse(req.query);
    const limit = input?.limit ?? 50;
    const list = await storage.listFuelRecordsForDriver(driverId, limit);
    res.json(list);
  });

  app.post(api.driver.fuel.create.path, requireDriver, async (req: any, res) => {
    try {
      const driverId = getDriverIdFromReq(req)!;
      const input = api.driver.fuel.create.input.parse(req.body);
      const created = await storage.createFuelRecord(driverId, input);

      const driver = await storage.getDriverById(driverId);
      if (driver) {
        await sendFuelRecordMessages({
          fuelRecord: created,
          driver,
          adminPhoneNumber: process.env.ADMIN_PHONE_NUMBER,
        });
        await logActivity("driver", String(driverId), driver.fullName, "create_fuel", "fuel", String(created.id), `وقود: ${created.liters} لتر`);
      }

      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  // --------------------------------------------
  // DRIVER NOTIFICATIONS
  // --------------------------------------------
  app.get(api.driver.notifications.listMine.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const input = api.driver.notifications.listMine.input?.parse(req.query);
    const limit = input?.limit ?? 50;
    const list = await storage.listNotificationsForDriver(driverId, limit);
    res.json(list);
  });

  app.get(api.driver.notifications.unreadCount.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const count = await storage.getUnreadCount(driverId);
    res.json({ count });
  });

  app.post(api.driver.notifications.markRead.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverIdFromReq(req)!;
    const id = Number(req.params.id);
    const updated = await storage.markNotificationRead(driverId, id);
    if (!updated) return res.status(404).json({ message: "Not found" });
    res.json(updated);
  });

  // --------------------------------------------
  // ADMIN (requires Replit login)
  // --------------------------------------------
  function requireAdmin(req: any, res: any, next: any) {
    if (!req.isAuthenticated?.() || !req.user?.claims?.sub) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const userId = req.user.claims.sub;
    storage.listAdminUsers().then((allUsers) => {
      const u = allUsers.find((u) => u.id === userId);
      req.user.adminRole = u?.adminRole ?? "accountant";
      next();
    }).catch(() => {
      req.user.adminRole = "accountant";
      next();
    });
  }

  function requirePermission(permission: string) {
    return (req: any, res: any, next: any) => {
      if (!hasPermission(req.user?.adminRole, permission)) {
        return res.status(403).json({ message: "ليس لديك صلاحية لهذا الإجراء" });
      }
      next();
    };
  }

  app.get(api.admin.messageTemplates.list.path, requireAdmin, async (_req, res) => {
    const list = await storage.listMessageTemplates();
    res.json(list);
  });

  app.patch(api.admin.messageTemplates.update.path, requireAdmin, requirePermission("manage_templates"), async (req: any, res) => {
    try {
      const key = String(req.params.key);
      const input = api.admin.messageTemplates.update.input.parse(req.body);
      const updated = await storage.updateMessageTemplate(key, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "update_template", "template", key, JSON.stringify(input));
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }
      throw err;
    }
  });

  app.get(api.admin.messageLogs.list.path, requireAdmin, async (req, res) => {
    const input = api.admin.messageLogs.list.input?.parse(req.query);
    const limit = input?.limit ?? 100;
    const list = await storage.listMessageLogs(limit);
    res.json(list);
  });

  app.get(api.admin.notifications.list.path, requireAdmin, async (req, res) => {
    const input = api.admin.notifications.list.input?.parse(req.query);
    const limit = input?.limit ?? 100;
    const list = await storage.listNotificationsForAdmin(limit);
    res.json(list);
  });

  // ADMIN DRIVERS
  app.get(api.admin.drivers.list.path, requireAdmin, async (_req, res) => {
    const list = await storage.listAllDrivers();
    res.json(list);
  });

  app.post(api.admin.drivers.create.path, requireAdmin, requirePermission("manage_drivers"), async (req: any, res) => {
    try {
      const input = api.admin.drivers.create.input.parse(req.body);
      const driver = await storage.createDriver(input);
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "create_driver", "driver", String(driver.id), driver.fullName);
      res.status(201).json(driver);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      if (err?.code === "23505") {
        return res.status(400).json({ message: "رقم الهاتف مسجل مسبقاً" });
      }
      throw err;
    }
  });

  app.patch(api.admin.drivers.update.path, requireAdmin, requirePermission("manage_drivers"), async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.drivers.update.input.parse(req.body);
      const updated = await storage.updateDriver(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "update_driver", "driver", String(id), JSON.stringify(input));
      res.json(updated);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      if (err?.code === "23505") {
        return res.status(400).json({ message: "رقم الهاتف مسجل مسبقاً" });
      }
      throw err;
    }
  });

  // ADMIN USERS & ROLES
  app.get(api.admin.users.list.path, requireAdmin, requirePermission("manage_roles"), async (_req, res) => {
    const list = await storage.listAdminUsers();
    res.json(list);
  });

  app.patch(api.admin.users.updateRole.path, requireAdmin, requirePermission("manage_roles"), async (req: any, res) => {
    try {
      const userId = String(req.params.id);
      const input = api.admin.users.updateRole.input.parse(req.body);
      const admin = getAdminInfo(req);
      if (userId === admin.id) {
        return res.status(400).json({ message: "لا يمكنك تغيير صلاحيتك الخاصة" });
      }
      const updated = await storage.updateUserRole(userId, input.role as AdminRole);
      if (!updated) return res.status(404).json({ message: "المستخدم غير موجود" });
      await logActivity("admin", admin.id, admin.name, "update_role", "user", userId, `Role → ${input.role}`);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
    }
  });

  // MY PERMISSIONS
  app.get(api.admin.myPermissions.path, requireAdmin, async (req: any, res) => {
    const role = req.user?.adminRole ?? "accountant";
    const permissions = ROLE_PERMISSIONS[role] ?? ROLE_PERMISSIONS["accountant"];
    res.json({ role, permissions });
  });

  // ADMIN ACTIVITY LOGS
  app.get(api.admin.activityLogs.list.path, requireAdmin, requirePermission("view_activity"), async (req, res) => {
    const input = api.admin.activityLogs.list.input?.parse(req.query);
    const limit = input?.limit ?? 100;
    const list = await storage.listActivityLogs(limit);
    res.json(list);
  });

  // ADMIN VEHICLES
  app.get(api.admin.vehicles.list.path, requireAdmin, requirePermission("manage_vehicles"), async (_req, res) => {
    const list = await storage.listVehicles();
    res.json(list);
  });

  app.post(api.admin.vehicles.create.path, requireAdmin, requirePermission("manage_vehicles"), async (req: any, res) => {
    try {
      const input = api.admin.vehicles.create.input.parse(req.body);
      const vehicle = await storage.createVehicle(input);
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "create_vehicle", "vehicle", String(vehicle.id), `لوحة: ${vehicle.plateNumber}`);
      res.status(201).json(vehicle);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      if (err?.code === "23505") {
        return res.status(400).json({ message: "رقم اللوحة مسجل مسبقاً" });
      }
      throw err;
    }
  });

  app.patch(api.admin.vehicles.update.path, requireAdmin, requirePermission("manage_vehicles"), async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.vehicles.update.input.parse(req.body);
      const updated = await storage.updateVehicle(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "update_vehicle", "vehicle", String(id), JSON.stringify(input));
      res.json(updated);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      if (err?.code === "23505") {
        return res.status(400).json({ message: "رقم اللوحة مسجل مسبقاً" });
      }
      throw err;
    }
  });

  // ADMIN TRIP APPROVALS
  app.get(api.admin.tripApprovals.list.path, requireAdmin, requirePermission("approve_trips"), async (req, res) => {
    const input = api.admin.tripApprovals.list.input?.parse(req.query);
    const list = await storage.listAllTrips(input?.status, input?.limit);
    res.json(list);
  });

  app.patch(api.admin.tripApprovals.updateStatus.path, requireAdmin, requirePermission("approve_trips"), async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.tripApprovals.updateStatus.input.parse(req.body);
      const admin = getAdminInfo(req);
      const updated = await storage.updateTripStatus(id, input.status, admin.name);
      if (!updated) return res.status(404).json({ message: "Not found" });
      await logActivity("admin", admin.id, admin.name, "update_trip_status", "trip", String(id), `الحالة → ${input.status}`);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
    }
  });

  // ADMIN EXPENSE REPORT
  app.get(api.admin.expenseReport.get.path, requireAdmin, requirePermission("view_reports"), async (req, res) => {
    const input = api.admin.expenseReport.get.input?.parse(req.query);
    const report = await storage.getExpenseReport(input?.fromDate, input?.toDate, input?.driverId);
    res.json(report);
  });

  // ADMIN MAINTENANCE
  app.get(api.admin.maintenance.list.path, requireAdmin, requirePermission("manage_vehicles"), async (req, res) => {
    const input = api.admin.maintenance.list.input?.parse(req.query);
    const list = await storage.listMaintenanceRecords(input?.status, input?.vehicleId, input?.limit);
    res.json(list);
  });

  app.post(api.admin.maintenance.create.path, requireAdmin, requirePermission("manage_vehicles"), async (req: any, res) => {
    try {
      const input = api.admin.maintenance.create.input.parse(req.body);
      const record = await storage.createMaintenanceRecord(input as any);
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "create_maintenance", "maintenance", String(record.id), record.title);
      res.status(201).json(record);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
    }
  });

  app.patch(api.admin.maintenance.update.path, requireAdmin, requirePermission("manage_vehicles"), async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.maintenance.update.input.parse(req.body);
      const updated = await storage.updateMaintenanceRecord(id, input as any);
      if (!updated) return res.status(404).json({ message: "Not found" });
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "update_maintenance", "maintenance", String(id), JSON.stringify(input));
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
    }
  });

  // ADMIN INVENTORY
  app.get(api.admin.inventory.list.path, requireAdmin, requirePermission("manage_vehicles"), async (req, res) => {
    const input = api.admin.inventory.list.input?.parse(req.query);
    const list = await storage.listInventoryItems(input?.category, input?.limit);
    res.json(list);
  });

  app.post(api.admin.inventory.create.path, requireAdmin, requirePermission("manage_vehicles"), async (req: any, res) => {
    try {
      const input = api.admin.inventory.create.input.parse(req.body);
      const item = await storage.createInventoryItem(input as any);
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "create_inventory", "inventory", String(item.id), item.name);
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
    }
  });

  app.patch(api.admin.inventory.update.path, requireAdmin, requirePermission("manage_vehicles"), async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.inventory.update.input.parse(req.body);
      const updated = await storage.updateInventoryItem(id, input as any);
      if (!updated) return res.status(404).json({ message: "Not found" });
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "update_inventory", "inventory", String(id), JSON.stringify(input));
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      throw err;
    }
  });

  app.post("/api/admin/daily-summary/send", requireAdmin, requirePermission("view_reports"), async (req: any, res) => {
    try {
      await generateAndSendDailySummary();
      const admin = getAdminInfo(req);
      await logActivity("admin", admin.id, admin.name, "send_daily_summary", "system", undefined, "Manual trigger");
      res.json({ success: true, message: "تم إرسال الملخص اليومي" });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "فشل إرسال الملخص" });
    }
  });

  return httpServer;
}
