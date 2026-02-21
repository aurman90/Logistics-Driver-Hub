import { and, desc, eq, isNull, sql } from "drizzle-orm";
import {
  activityLogs,
  drivers,
  driverSessions,
  fuelRecords,
  messageLogs,
  messageTemplates,
  notifications,
  trips,
  vehicles,
  maintenanceRecords,
  inventoryItems,
  type ActivityLog,
  type Driver,
  type DriverSession,
  type EarningsSummaryResponse,
  type FuelRecord,
  type InsertActivityLog,
  type InsertDriver,
  type InsertFuelRecord,
  type InsertTrip,
  type InsertVehicle,
  type InsertMaintenanceRecord,
  type InsertInventoryItem,
  type MaintenanceRecord,
  type InventoryItem,
  type MessageLog,
  type MessageTemplate,
  type Notification,
  type Trip,
  type UpdateMessageTemplateRequest,
  type Vehicle,
} from "@shared/schema";
import { users } from "@shared/models/auth";
import type { User, AdminRole } from "@shared/models/auth";
import { db } from "./db";

export interface IStorage {
  // Driver context (OTP simulation)
  getOrCreateDriverByPhone(phoneNumber: string): Promise<Driver>;
  getDriverById(id: number): Promise<Driver | undefined>;

  // Trips
  listTripsForDriver(driverId: number, limit: number, cursor?: number): Promise<Trip[]>;
  createTripForDriver(driverId: number, input: InsertTrip): Promise<Trip>;
  getEarningsSummary(driverId: number, fromDate?: string, toDate?: string): Promise<EarningsSummaryResponse>;

  // Fuel records
  listFuelRecordsForDriver(driverId: number, limit: number): Promise<FuelRecord[]>;
  createFuelRecord(driverId: number, input: Omit<InsertFuelRecord, "driverId">): Promise<FuelRecord>;

  // Message templates + logs
  listMessageTemplates(): Promise<MessageTemplate[]>;
  updateMessageTemplate(key: string, updates: UpdateMessageTemplateRequest): Promise<MessageTemplate | undefined>;
  addMessageLog(log: Omit<MessageLog, "id" | "createdAt">): Promise<MessageLog>;
  listMessageLogs(limit: number): Promise<MessageLog[]>;

  // Notifications
  addNotification(notification: Omit<Notification, "id" | "createdAt" | "isRead"> & { isRead?: boolean }): Promise<Notification>;
  listNotificationsForDriver(driverId: number, limit: number): Promise<Notification[]>;
  listNotificationsForAdmin(limit: number): Promise<Notification[]>;
  markNotificationRead(driverId: number, id: number): Promise<Notification | undefined>;
  getUnreadCount(driverId: number): Promise<number>;

  // Admin driver management
  listAllDrivers(): Promise<Driver[]>;
  createDriver(input: InsertDriver): Promise<Driver>;
  updateDriver(id: number, updates: Partial<Pick<Driver, 'fullName' | 'phoneNumber' | 'isActive'>>): Promise<Driver | undefined>;

  // Admin users & roles
  listAdminUsers(): Promise<User[]>;
  updateUserRole(userId: string, role: AdminRole): Promise<User | undefined>;

  // Driver sessions
  createDriverSession(driverId: number, sessionToken: string): Promise<DriverSession>;
  getDriverSessionByToken(token: string): Promise<DriverSession | undefined>;
  deactivateDriverSession(token: string): Promise<void>;

  // Activity logs
  addActivityLog(log: Omit<InsertActivityLog, "id" | "createdAt">): Promise<ActivityLog>;
  listActivityLogs(limit: number): Promise<ActivityLog[]>;

  // Vehicle management
  listVehicles(): Promise<Vehicle[]>;
  createVehicle(input: InsertVehicle): Promise<Vehicle>;
  updateVehicle(id: number, updates: Partial<Pick<Vehicle, 'plateNumber' | 'type' | 'model' | 'year' | 'driverId' | 'isActive'>>): Promise<Vehicle | undefined>;
  getVehicleByDriverId(driverId: number): Promise<Vehicle | undefined>;

  // Trip approvals
  listAllTrips(status?: string, limit?: number): Promise<(Trip & { driverName?: string })[]>;
  updateTripStatus(id: number, status: string, reviewedBy: string): Promise<Trip | undefined>;

  // Maintenance records
  listMaintenanceRecords(status?: string, vehicleId?: number, limit?: number): Promise<(MaintenanceRecord & { vehiclePlate?: string })[]>;
  createMaintenanceRecord(input: InsertMaintenanceRecord): Promise<MaintenanceRecord>;
  updateMaintenanceRecord(id: number, updates: Partial<MaintenanceRecord>): Promise<MaintenanceRecord | undefined>;

  // Inventory items
  listInventoryItems(category?: string, limit?: number): Promise<InventoryItem[]>;
  createInventoryItem(input: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: number, updates: Partial<InventoryItem>): Promise<InventoryItem | undefined>;

  // Expense report
  getExpenseReport(fromDate?: string, toDate?: string, driverId?: number): Promise<{
    drivers: Array<{
      driverId: number;
      driverName: string;
      totalTrips: number;
      totalEarnings: number;
      totalFuelCost: number;
      totalFuelLiters: number;
      netProfit: number;
    }>;
    totals: {
      totalTrips: number;
      totalEarnings: number;
      totalFuelCost: number;
      totalFuelLiters: number;
      netProfit: number;
    };
  }>;

  // Seed
  seedIfEmpty(): Promise<void>;
  ensureSuperAdmin(email: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getOrCreateDriverByPhone(phoneNumber: string): Promise<Driver> {
    const existing = await db
      .select()
      .from(drivers)
      .where(eq(drivers.phoneNumber, phoneNumber))
      .limit(1);

    if (existing[0]) return existing[0];

    const [created] = await db
      .insert(drivers)
      .values({
        phoneNumber,
        fullName: "سائق", // generic Arabic name; can be updated later
        isActive: true,
      })
      .returning();

    return created;
  }

  async getDriverById(id: number): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id)).limit(1);
    return driver;
  }

  async listTripsForDriver(driverId: number, limit: number, cursor?: number): Promise<Trip[]> {
    const conditions = [eq(trips.driverId, driverId)];
    if (cursor) {
      conditions.push(sql`${trips.id} < ${cursor}` as any);
    }

    return db
      .select()
      .from(trips)
      .where(and(...conditions))
      .orderBy(desc(trips.createdAt), desc(trips.id))
      .limit(limit);
  }

  async createTripForDriver(driverId: number, input: InsertTrip): Promise<Trip> {
    const [created] = await db
      .insert(trips)
      .values({
        ...input,
        driverId,
      })
      .returning();

    return created;
  }

  async listFuelRecordsForDriver(driverId: number, limit: number): Promise<FuelRecord[]> {
    return db
      .select()
      .from(fuelRecords)
      .where(eq(fuelRecords.driverId, driverId))
      .orderBy(desc(fuelRecords.createdAt), desc(fuelRecords.id))
      .limit(limit);
  }

  async createFuelRecord(driverId: number, input: Omit<InsertFuelRecord, "driverId">): Promise<FuelRecord> {
    const liters = parseFloat(input.liters) || 0;
    const price = parseFloat(input.pricePerLiter) || 0;
    const totalCost = (liters * price).toFixed(2);

    const [created] = await db
      .insert(fuelRecords)
      .values({
        ...input,
        driverId,
        totalCost,
      })
      .returning();

    return created;
  }

  async getEarningsSummary(driverId: number, fromDate?: string, toDate?: string): Promise<EarningsSummaryResponse> {
    const conditions = [eq(trips.driverId, driverId), eq(trips.status, "approved")];

    if (fromDate) {
      conditions.push(sql`${trips.createdAt} >= ${new Date(fromDate)}` as any);
    }
    if (toDate) {
      const endOfDay = new Date(toDate);
      endOfDay.setHours(23, 59, 59, 999);
      conditions.push(sql`${trips.createdAt} <= ${endOfDay}` as any);
    }

    const [row] = await db
      .select({
        totalTrips: sql<number>`count(*)`.mapWith(Number),
        totalEarnings: sql<number>`coalesce(sum(${trips.fareAmount}), 0)`.mapWith(Number),
      })
      .from(trips)
      .where(and(...conditions));

    return {
      totalTrips: row?.totalTrips ?? 0,
      totalEarnings: row?.totalEarnings ?? 0,
      fromDate,
      toDate,
    };
  }

  async listMessageTemplates(): Promise<MessageTemplate[]> {
    return db.select().from(messageTemplates).orderBy(messageTemplates.key);
  }

  async updateMessageTemplate(
    key: string,
    updates: UpdateMessageTemplateRequest,
  ): Promise<MessageTemplate | undefined> {
    const [updated] = await db
      .update(messageTemplates)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(messageTemplates.key, key))
      .returning();

    return updated;
  }

  async addMessageLog(log: Omit<MessageLog, "id" | "createdAt">): Promise<MessageLog> {
    const [created] = await db
      .insert(messageLogs)
      .values({
        ...log,
      })
      .returning();

    return created;
  }

  async listMessageLogs(limit: number): Promise<MessageLog[]> {
    return db
      .select()
      .from(messageLogs)
      .orderBy(desc(messageLogs.createdAt), desc(messageLogs.id))
      .limit(limit);
  }

  async addNotification(
    notification: Omit<Notification, "id" | "createdAt" | "isRead"> & { isRead?: boolean },
  ): Promise<Notification> {
    const [created] = await db
      .insert(notifications)
      .values({
        ...notification,
        isRead: notification.isRead ?? false,
      })
      .returning();

    return created;
  }

  async listNotificationsForDriver(driverId: number, limit: number): Promise<Notification[]> {
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.driverId, driverId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(limit);
  }

  async listNotificationsForAdmin(limit: number): Promise<Notification[]> {
    return db
      .select()
      .from(notifications)
      .where(isNull(notifications.driverId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(limit);
  }

  async markNotificationRead(driverId: number, id: number): Promise<Notification | undefined> {
    const [updated] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.driverId, driverId)))
      .returning();

    return updated;
  }

  async getUnreadCount(driverId: number): Promise<number> {
    const [row] = await db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(notifications)
      .where(and(eq(notifications.driverId, driverId), eq(notifications.isRead, false)));

    return row?.count ?? 0;
  }

  async listAllDrivers(): Promise<Driver[]> {
    return db.select().from(drivers).orderBy(desc(drivers.createdAt));
  }

  async createDriver(input: InsertDriver): Promise<Driver> {
    const [created] = await db.insert(drivers).values(input).returning();
    return created;
  }

  async updateDriver(id: number, updates: Partial<Pick<Driver, 'fullName' | 'phoneNumber' | 'isActive'>>): Promise<Driver | undefined> {
    const [updated] = await db.update(drivers).set(updates).where(eq(drivers.id, id)).returning();
    return updated;
  }

  async listAdminUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: string, role: AdminRole): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ adminRole: role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async createDriverSession(driverId: number, sessionToken: string): Promise<DriverSession> {
    const [created] = await db
      .insert(driverSessions)
      .values({ driverId, sessionToken, isActive: true })
      .returning();
    return created;
  }

  async getDriverSessionByToken(token: string): Promise<DriverSession | undefined> {
    const [session] = await db
      .select()
      .from(driverSessions)
      .where(and(eq(driverSessions.sessionToken, token), eq(driverSessions.isActive, true)))
      .limit(1);
    return session;
  }

  async deactivateDriverSession(token: string): Promise<void> {
    await db
      .update(driverSessions)
      .set({ isActive: false })
      .where(eq(driverSessions.sessionToken, token));
  }

  async addActivityLog(log: Omit<InsertActivityLog, "id" | "createdAt">): Promise<ActivityLog> {
    const [created] = await db.insert(activityLogs).values(log).returning();
    return created;
  }

  async listActivityLogs(limit: number): Promise<ActivityLog[]> {
    return db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
      .limit(limit);
  }

  async listVehicles(): Promise<Vehicle[]> {
    return db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
  }

  async createVehicle(input: InsertVehicle): Promise<Vehicle> {
    const [created] = await db.insert(vehicles).values(input).returning();
    return created;
  }

  async updateVehicle(id: number, updates: Partial<Pick<Vehicle, 'plateNumber' | 'type' | 'model' | 'year' | 'driverId' | 'isActive'>>): Promise<Vehicle | undefined> {
    const [updated] = await db.update(vehicles).set(updates).where(eq(vehicles.id, id)).returning();
    return updated;
  }

  async getVehicleByDriverId(driverId: number): Promise<Vehicle | undefined> {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.driverId, driverId)).limit(1);
    return vehicle;
  }

  async listAllTrips(status?: string, limit?: number): Promise<(Trip & { driverName?: string })[]> {
    const conditions: any[] = [];
    if (status) {
      conditions.push(eq(trips.status, status));
    }

    const rows = await db
      .select({
        trip: trips,
        driverName: drivers.fullName,
      })
      .from(trips)
      .leftJoin(drivers, eq(trips.driverId, drivers.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(trips.createdAt), desc(trips.id))
      .limit(limit ?? 200);

    return rows.map((r) => ({
      ...r.trip,
      driverName: r.driverName ?? undefined,
    }));
  }

  async updateTripStatus(id: number, status: string, reviewedBy: string): Promise<Trip | undefined> {
    const [updated] = await db
      .update(trips)
      .set({ status, reviewedBy, reviewedAt: new Date() })
      .where(eq(trips.id, id))
      .returning();
    return updated;
  }

  async getExpenseReport(fromDate?: string, toDate?: string, driverId?: number): Promise<{
    drivers: Array<{
      driverId: number;
      driverName: string;
      totalTrips: number;
      totalEarnings: number;
      totalFuelCost: number;
      totalFuelLiters: number;
      netProfit: number;
    }>;
    totals: {
      totalTrips: number;
      totalEarnings: number;
      totalFuelCost: number;
      totalFuelLiters: number;
      netProfit: number;
    };
  }> {
    const tripConditions: any[] = [eq(trips.status, "approved")];
    const fuelConditions: any[] = [];

    if (fromDate) {
      tripConditions.push(sql`${trips.createdAt} >= ${new Date(fromDate)}`);
      fuelConditions.push(sql`${fuelRecords.createdAt} >= ${new Date(fromDate)}`);
    }
    if (toDate) {
      const endOfDay = new Date(toDate);
      endOfDay.setHours(23, 59, 59, 999);
      tripConditions.push(sql`${trips.createdAt} <= ${endOfDay}`);
      fuelConditions.push(sql`${fuelRecords.createdAt} <= ${endOfDay}`);
    }
    if (driverId) {
      tripConditions.push(eq(trips.driverId, driverId));
      fuelConditions.push(eq(fuelRecords.driverId, driverId));
    }

    const tripData = await db
      .select({
        driverId: trips.driverId,
        totalTrips: sql<number>`count(*)`.mapWith(Number),
        totalEarnings: sql<number>`coalesce(sum(${trips.fareAmount}), 0)`.mapWith(Number),
      })
      .from(trips)
      .where(and(...tripConditions))
      .groupBy(trips.driverId);

    const fuelData = await db
      .select({
        driverId: fuelRecords.driverId,
        totalFuelCost: sql<number>`coalesce(sum(cast(${fuelRecords.totalCost} as numeric)), 0)`.mapWith(Number),
        totalFuelLiters: sql<number>`coalesce(sum(cast(${fuelRecords.liters} as numeric)), 0)`.mapWith(Number),
      })
      .from(fuelRecords)
      .where(fuelConditions.length > 0 ? and(...fuelConditions) : undefined)
      .groupBy(fuelRecords.driverId);

    const allDriverIds = new Set<number>();
    const tripMap = new Map<number, { totalTrips: number; totalEarnings: number }>();
    const fuelMap = new Map<number, { totalFuelCost: number; totalFuelLiters: number }>();

    for (const row of tripData) {
      allDriverIds.add(row.driverId);
      tripMap.set(row.driverId, { totalTrips: row.totalTrips, totalEarnings: row.totalEarnings });
    }
    for (const row of fuelData) {
      allDriverIds.add(row.driverId);
      fuelMap.set(row.driverId, { totalFuelCost: row.totalFuelCost, totalFuelLiters: row.totalFuelLiters });
    }

    const driverNames = new Map<number, string>();
    if (allDriverIds.size > 0) {
      const driverRows = await db.select({ id: drivers.id, fullName: drivers.fullName }).from(drivers);
      for (const d of driverRows) {
        driverNames.set(d.id, d.fullName);
      }
    }

    const driverResults: Array<{
      driverId: number;
      driverName: string;
      totalTrips: number;
      totalEarnings: number;
      totalFuelCost: number;
      totalFuelLiters: number;
      netProfit: number;
    }> = [];

    let totalTrips = 0;
    let totalEarnings = 0;
    let totalFuelCost = 0;
    let totalFuelLiters = 0;

    for (const did of Array.from(allDriverIds)) {
      const t = tripMap.get(did) ?? { totalTrips: 0, totalEarnings: 0 };
      const f = fuelMap.get(did) ?? { totalFuelCost: 0, totalFuelLiters: 0 };
      const netProfit = t.totalEarnings - f.totalFuelCost;

      driverResults.push({
        driverId: did,
        driverName: driverNames.get(did) ?? "Unknown",
        totalTrips: t.totalTrips,
        totalEarnings: t.totalEarnings,
        totalFuelCost: f.totalFuelCost,
        totalFuelLiters: f.totalFuelLiters,
        netProfit,
      });

      totalTrips += t.totalTrips;
      totalEarnings += t.totalEarnings;
      totalFuelCost += f.totalFuelCost;
      totalFuelLiters += f.totalFuelLiters;
    }

    return {
      drivers: driverResults,
      totals: {
        totalTrips,
        totalEarnings,
        totalFuelCost,
        totalFuelLiters,
        netProfit: totalEarnings - totalFuelCost,
      },
    };
  }

  async listMaintenanceRecords(status?: string, vehicleId?: number, limit?: number): Promise<(MaintenanceRecord & { vehiclePlate?: string })[]> {
    const conditions: any[] = [];
    if (status) conditions.push(eq(maintenanceRecords.status, status));
    if (vehicleId) conditions.push(eq(maintenanceRecords.vehicleId, vehicleId));

    const rows = await db
      .select({
        record: maintenanceRecords,
        vehiclePlate: vehicles.plateNumber,
      })
      .from(maintenanceRecords)
      .leftJoin(vehicles, eq(maintenanceRecords.vehicleId, vehicles.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(maintenanceRecords.createdAt), desc(maintenanceRecords.id))
      .limit(limit ?? 200);

    return rows.map((r) => ({
      ...r.record,
      vehiclePlate: r.vehiclePlate ?? undefined,
    }));
  }

  async createMaintenanceRecord(input: InsertMaintenanceRecord): Promise<MaintenanceRecord> {
    const [created] = await db.insert(maintenanceRecords).values(input).returning();
    return created;
  }

  async updateMaintenanceRecord(id: number, updates: Partial<MaintenanceRecord>): Promise<MaintenanceRecord | undefined> {
    const { id: _id, createdAt: _ca, ...safeUpdates } = updates as any;
    const [updated] = await db.update(maintenanceRecords).set(safeUpdates).where(eq(maintenanceRecords.id, id)).returning();
    return updated;
  }

  async listInventoryItems(category?: string, limit?: number): Promise<InventoryItem[]> {
    const conditions: any[] = [];
    if (category) conditions.push(eq(inventoryItems.category, category));

    return db
      .select()
      .from(inventoryItems)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(inventoryItems.createdAt), desc(inventoryItems.id))
      .limit(limit ?? 200);
  }

  async createInventoryItem(input: InsertInventoryItem): Promise<InventoryItem> {
    const [created] = await db.insert(inventoryItems).values(input).returning();
    return created;
  }

  async updateInventoryItem(id: number, updates: Partial<InventoryItem>): Promise<InventoryItem | undefined> {
    const { id: _id, createdAt: _ca, ...safeUpdates } = updates as any;
    const [updated] = await db.update(inventoryItems).set(safeUpdates).where(eq(inventoryItems.id, id)).returning();
    return updated;
  }

  async seedIfEmpty(): Promise<void> {
    const existingDrivers = await db.select({ id: drivers.id }).from(drivers).limit(1);
    if (existingDrivers.length === 0) {
      const [d1] = await db
        .insert(drivers)
        .values({
          fullName: "أحمد السائق",
          phoneNumber: "+966500000001",
          isActive: true,
        })
        .returning();

      await db
        .insert(trips)
        .values([
          {
            driverId: d1.id,
            invoiceNumber: "INV-1001",
            origin: "الرياض",
            destination: "جدة",
            customerPhoneNumber: "+966511111111",
            fareAmount: 250,
          },
          {
            driverId: d1.id,
            invoiceNumber: "INV-1002",
            origin: "الرياض",
            destination: "الدمام",
            customerPhoneNumber: "+966522222222",
            fareAmount: 180,
          },
        ])
        .returning();
    }

    const existingTemplates = await db
      .select({ id: messageTemplates.id })
      .from(messageTemplates)
      .limit(1);

    if (existingTemplates.length === 0) {
      await db
        .insert(messageTemplates)
        .values([
          {
            key: "driver_trip_saved",
            enabled: true,
            body: "تم تسجيل رحلتك بنجاح — رقم الفاتورة: {{invoiceNumber}}",
          },
          {
            key: "admin_trip_saved",
            enabled: true,
            body: "تم تسجيل رحلة جديدة بواسطة {{driverName}}",
          },
          {
            key: "customer_trip_saved",
            enabled: true,
            body: "تم شحن الطلب — رقم الفاتورة: {{invoiceNumber}}",
          },
          {
            key: "driver_fuel_saved",
            enabled: true,
            body: "تم تسجيل تعبئة وقود: {{liters}} لتر بسعر {{pricePerLiter}} — الإجمالي: {{totalCost}}",
          },
          {
            key: "admin_fuel_saved",
            enabled: true,
            body: "تعبئة وقود جديدة بواسطة {{driverName}}: {{liters}} لتر — الإجمالي: {{totalCost}}",
          },
        ])
        .returning();
    } else {
      const existingKeys = await db.select({ key: messageTemplates.key }).from(messageTemplates);
      const keySet = new Set(existingKeys.map((r) => r.key));
      const fuelTemplates = [
        {
          key: "driver_fuel_saved",
          enabled: true,
          body: "تم تسجيل تعبئة وقود: {{liters}} لتر بسعر {{pricePerLiter}} — الإجمالي: {{totalCost}}",
        },
        {
          key: "admin_fuel_saved",
          enabled: true,
          body: "تعبئة وقود جديدة بواسطة {{driverName}}: {{liters}} لتر — الإجمالي: {{totalCost}}",
        },
      ].filter((t) => !keySet.has(t.key));

      if (fuelTemplates.length > 0) {
        await db.insert(messageTemplates).values(fuelTemplates).returning();
      }
    }

    const existingNotifications = await db
      .select({ id: notifications.id })
      .from(notifications)
      .limit(1);

    if (existingNotifications.length === 0) {
      await db
        .insert(notifications)
        .values([
          {
            type: "new_trip",
            severity: "info",
            title: "رحلة جديدة",
            message: "تم تجهيز النظام للتنبيهات الذكية.",
            driverId: null,
            tripId: null,
            isRead: false,
          },
        ])
        .returning();
    }
  }
  async ensureSuperAdmin(email: string): Promise<void> {
    await db
      .update(users)
      .set({ adminRole: "super_admin" })
      .where(eq(users.email, email));
  }
}

export const storage = new DatabaseStorage();
