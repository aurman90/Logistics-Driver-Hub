import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";

import { api } from "@shared/routes";
import { storage } from "./storage";
import { registerAuthRoutes, setupAuth } from "./replit_integrations/auth";

import { sendTripSavedMessages } from "./services/whatsapp";
import { notifyNewTrip } from "./services/notifications";
import { sendSms, sendWhatsApp, sendVerifyOtp, checkVerifyOtp, isVerifyConfigured } from "./services/twilio";

function getDriverSession(req: any): { driverId?: number } {
  return (req.session ?? {}) as { driverId?: number };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Seed core data once on startup
  await storage.seedIfEmpty();

  // --------------------------------------------
  // DRIVER OTP (VIA TWILIO VERIFY API — WHATSAPP WITH SMS FALLBACK)
  // --------------------------------------------
  app.post(api.driver.requestOtp.path, async (req, res) => {
    try {
      api.driver.requestOtp.input.parse(req.body);
      const phone = req.body.phoneNumber;

      req.session.driverOtpPhoneNumber = phone;

      if (isVerifyConfigured()) {
        const result = await sendVerifyOtp(phone, "whatsapp");
        if (result.success) {
          return res.json({ ok: true });
        }
        console.warn("[OTP] Verify WhatsApp failed, trying SMS:", result.error);
        const smsResult = await sendVerifyOtp(phone, "sms");
        if (smsResult.success) {
          return res.json({ ok: true });
        }
        console.error("[OTP] Verify failed on both channels:", smsResult.error);
        return res.status(400).json({
          message: "تعذر إرسال رمز التحقق. تأكد من صحة رقم الهاتف.",
        });
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      req.session.driverOtpCode = code;
      const otpMessage = `رمز التحقق الخاص بك في Hemays: ${code}`;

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

      if (isVerifyConfigured()) {
        const result = await checkVerifyOtp(input.phoneNumber, input.code);
        if (!result.success) {
          return res.json({ ok: false });
        }
        const driver = await storage.getOrCreateDriverByPhone(input.phoneNumber);
        req.session.driverId = driver.id;
        return res.json({ ok: true });
      }

      const expectedPhone = req.session.driverOtpPhoneNumber;
      const expectedCode = req.session.driverOtpCode;

      if (expectedPhone !== input.phoneNumber || expectedCode !== input.code) {
        return res.json({ ok: false });
      }

      const driver = await storage.getOrCreateDriverByPhone(input.phoneNumber);
      req.session.driverId = driver.id;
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

  // Driver auth guard
  function requireDriver(req: any, res: any, next: any) {
    const sess = getDriverSession(req);
    if (!sess.driverId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  }

  // --------------------------------------------
  // DRIVER ME
  // --------------------------------------------
  app.get(api.driver.me.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverSession(req).driverId!;
    const driver = await storage.getDriverById(driverId);
    res.json(driver ?? null);
  });

  // --------------------------------------------
  // DRIVER TRIPS
  // --------------------------------------------
  app.get(api.driver.trips.listMine.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverSession(req).driverId!;
    const input = api.driver.trips.listMine.input?.parse(req.query);
    const limit = input?.limit ?? 50;
    const cursor = input?.cursor;

    const list = await storage.listTripsForDriver(driverId, limit, cursor);
    res.json(list);
  });

  app.post(api.driver.trips.create.path, requireDriver, async (req: any, res) => {
    try {
      const driverId = getDriverSession(req).driverId!;
      const input = api.driver.trips.create.input.parse(req.body);

      const created = await storage.createTripForDriver(driverId, input);
      const driver = await storage.getDriverById(driverId);

      if (driver) {
        await notifyNewTrip({ trip: created, driver });
        await sendTripSavedMessages({
          trip: created,
          driver,
          notifyCustomer: Boolean(created.customerPhoneNumber),
          adminPhoneNumber: process.env.ADMIN_PHONE_NUMBER,
        });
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
    const driverId = getDriverSession(req).driverId!;
    const input = api.driver.trips.earningsSummary.input?.parse(req.query);
    const summary = await storage.getEarningsSummary(driverId, input?.fromDate, input?.toDate);
    res.json(summary);
  });

  // --------------------------------------------
  // DRIVER NOTIFICATIONS
  // --------------------------------------------
  app.get(api.driver.notifications.listMine.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverSession(req).driverId!;
    const input = api.driver.notifications.listMine.input?.parse(req.query);
    const limit = input?.limit ?? 50;
    const list = await storage.listNotificationsForDriver(driverId, limit);
    res.json(list);
  });

  app.get(api.driver.notifications.unreadCount.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverSession(req).driverId!;
    const count = await storage.getUnreadCount(driverId);
    res.json({ count });
  });

  app.post(api.driver.notifications.markRead.path, requireDriver, async (req: any, res) => {
    const driverId = getDriverSession(req).driverId!;
    const id = Number(req.params.id);
    const updated = await storage.markNotificationRead(driverId, id);
    if (!updated) return res.status(404).json({ message: "Not found" });
    res.json(updated);
  });

  // --------------------------------------------
  // ADMIN (requires Replit login)
  // --------------------------------------------
  // Keep admin simple: check req.isAuthenticated
  function requireAdmin(req: any, res: any, next: any) {
    if (!req.isAuthenticated?.() || !req.user?.claims?.sub) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  }

  app.get(api.admin.messageTemplates.list.path, requireAdmin, async (_req, res) => {
    const list = await storage.listMessageTemplates();
    res.json(list);
  });

  app.patch(api.admin.messageTemplates.update.path, requireAdmin, async (req, res) => {
    try {
      const key = String((req as any).params.key);
      const input = api.admin.messageTemplates.update.input.parse(req.body);
      const updated = await storage.updateMessageTemplate(key, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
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

  app.post(api.admin.drivers.create.path, requireAdmin, async (req, res) => {
    try {
      const input = api.admin.drivers.create.input.parse(req.body);
      const driver = await storage.createDriver(input);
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

  app.patch(api.admin.drivers.update.path, requireAdmin, async (req, res) => {
    try {
      const id = Number((req as any).params.id);
      const input = api.admin.drivers.update.input.parse(req.body);
      const updated = await storage.updateDriver(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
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

  return httpServer;
}
