import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================
// AUTH TABLES (Replit Auth) — REQUIRED
// ============================================
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  adminRole: varchar("admin_role", { length: 32 }).default("supervisor"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// ============================================
// APP DOMAIN: Drivers / Trips / WhatsApp simulation / Notifications
// ============================================

export const drivers = pgTable(
  "drivers",
  {
    id: serial("id").primaryKey(),

    // Link to authenticated user (optional for now, but helpful for ownership)
    userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }),

    fullName: text("full_name").notNull(),
    phoneNumber: varchar("phone_number", { length: 32 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("drivers_phone_unique").on(table.phoneNumber),
    index("drivers_user_id_idx").on(table.userId),
  ],
);

export type Driver = typeof drivers.$inferSelect;
export const insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  createdAt: true,
});
export type InsertDriver = z.infer<typeof insertDriverSchema>;

export const tripStatuses = ["pending", "approved", "rejected"] as const;
export type TripStatus = (typeof tripStatuses)[number];

export const trips = pgTable(
  "trips",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driver_id")
      .notNull()
      .references(() => drivers.id, { onDelete: "restrict" }),

    invoiceNumber: varchar("invoice_number", { length: 32 }).notNull(),

    origin: text("origin"),
    destination: text("destination"),
    customerPhoneNumber: varchar("customer_phone_number", { length: 32 }),

    fareAmount: integer("fare_amount").notNull().default(0),
    weightTons: text("weight_tons"),
    purchaseOrder: varchar("purchase_order", { length: 64 }),

    status: varchar("status", { length: 16 }).notNull().default("pending"),
    reviewedBy: varchar("reviewed_by", { length: 255 }),
    reviewedAt: timestamp("reviewed_at"),

    tripDate: timestamp("trip_date").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("trips_invoice_unique").on(table.invoiceNumber),
    index("trips_driver_id_idx").on(table.driverId),
    index("trips_created_at_idx").on(table.createdAt),
    index("trips_status_idx").on(table.status),
  ],
);

export type Trip = typeof trips.$inferSelect;
export const insertTripSchema = createInsertSchema(trips).omit({
  id: true,
  createdAt: true,
});
export type InsertTrip = z.infer<typeof insertTripSchema>;

export const messageTemplates = pgTable(
  "message_templates",
  {
    id: serial("id").primaryKey(),

    // driver_trip_saved | admin_trip_saved | customer_trip_saved
    key: varchar("key", { length: 64 }).notNull(),

    enabled: boolean("enabled").notNull().default(true),
    body: text("body").notNull(),

    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("message_templates_key_unique").on(table.key)],
);

export type MessageTemplate = typeof messageTemplates.$inferSelect;
export const insertMessageTemplateSchema = createInsertSchema(
  messageTemplates,
).omit({ id: true, updatedAt: true });
export type InsertMessageTemplate = z.infer<typeof insertMessageTemplateSchema>;

export type MessageRecipient = "driver" | "admin" | "customer";
export type MessageChannel = "whatsapp" | "sms";
export type MessageStatus = "queued" | "sent" | "failed";

export const messageLogs = pgTable(
  "message_logs",
  {
    id: serial("id").primaryKey(),
    channel: varchar("channel", { length: 32 }).notNull(),
    recipientType: varchar("recipient_type", { length: 32 }).notNull(),

    // in simulation we store phone numbers as strings
    to: varchar("to", { length: 64 }),

    templateKey: varchar("template_key", { length: 64 }).notNull(),
    renderedBody: text("rendered_body").notNull(),

    relatedTripId: integer("related_trip_id").references(() => trips.id, {
      onDelete: "set null",
    }),

    status: varchar("status", { length: 32 }).notNull().default("queued"),
    error: text("error"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("message_logs_trip_idx").on(table.relatedTripId),
    index("message_logs_created_at_idx").on(table.createdAt),
  ],
);

export type MessageLog = typeof messageLogs.$inferSelect;

export type NotificationType =
  | "new_trip"
  | "invoice_generated"
  | "monthly_payroll"
  | "driver_activity";

export type NotificationSeverity = "info" | "warning" | "success";

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    type: varchar("type", { length: 64 }).notNull(),
    severity: varchar("severity", { length: 32 }).notNull().default("info"),
    title: text("title").notNull(),
    message: text("message").notNull(),

    driverId: integer("driver_id").references(() => drivers.id, {
      onDelete: "set null",
    }),
    tripId: integer("trip_id").references(() => trips.id, {
      onDelete: "set null",
    }),

    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("notifications_driver_idx").on(table.driverId),
    index("notifications_created_at_idx").on(table.createdAt),
  ],
);

export type Notification = typeof notifications.$inferSelect;

// ============================================
// VEHICLES — Vehicle management
// ============================================

export const vehicles = pgTable(
  "vehicles",
  {
    id: serial("id").primaryKey(),
    plateNumber: varchar("plate_number", { length: 32 }).notNull(),
    type: varchar("type", { length: 64 }).notNull(),
    model: varchar("model", { length: 64 }),
    year: integer("year"),
    driverId: integer("driver_id").references(() => drivers.id, { onDelete: "set null" }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("vehicles_plate_unique").on(table.plateNumber),
    index("vehicles_driver_id_idx").on(table.driverId),
  ],
);

export type Vehicle = typeof vehicles.$inferSelect;
export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  createdAt: true,
});
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;

// ============================================
// FUEL RECORDS — Driver fuel tracking
// ============================================

export const fuelRecords = pgTable(
  "fuel_records",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driver_id")
      .notNull()
      .references(() => drivers.id, { onDelete: "restrict" }),
    liters: text("liters").notNull(),
    pricePerLiter: text("price_per_liter").notNull(),
    kilometers: text("kilometers").notNull(),
    totalCost: text("total_cost"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("fuel_records_driver_id_idx").on(table.driverId),
    index("fuel_records_created_at_idx").on(table.createdAt),
  ],
);

export type FuelRecord = typeof fuelRecords.$inferSelect;
export const insertFuelRecordSchema = createInsertSchema(fuelRecords).omit({
  id: true,
  createdAt: true,
});
export type InsertFuelRecord = z.infer<typeof insertFuelRecordSchema>;

// ============================================
// DRIVER SESSIONS — Database-backed session for drivers
// ============================================

export const driverSessions = pgTable(
  "driver_sessions",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driver_id")
      .notNull()
      .references(() => drivers.id, { onDelete: "cascade" }),
    sessionToken: varchar("session_token", { length: 255 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("driver_sessions_token_unique").on(table.sessionToken),
    index("driver_sessions_driver_idx").on(table.driverId),
  ],
);

export type DriverSession = typeof driverSessions.$inferSelect;
export type InsertDriverSession = typeof driverSessions.$inferInsert;

// ============================================
// ACTIVITY LOGS — Audit trail for admin + driver actions
// ============================================

export type ActivityActorType = "admin" | "driver" | "system";

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: serial("id").primaryKey(),
    actorType: varchar("actor_type", { length: 16 }).notNull(),
    actorId: varchar("actor_id", { length: 255 }),
    actorName: varchar("actor_name", { length: 255 }),
    action: varchar("action", { length: 64 }).notNull(),
    resourceType: varchar("resource_type", { length: 64 }),
    resourceId: varchar("resource_id", { length: 255 }),
    details: text("details"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("activity_logs_created_at_idx").on(table.createdAt),
    index("activity_logs_actor_idx").on(table.actorType, table.actorId),
  ],
);

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;

// ============================================
// MAINTENANCE RECORDS — Vehicle maintenance tracking
// ============================================

export const maintenanceStatuses = ["scheduled", "in_progress", "completed", "cancelled"] as const;
export type MaintenanceStatus = (typeof maintenanceStatuses)[number];

export const maintenanceRecords = pgTable(
  "maintenance_records",
  {
    id: serial("id").primaryKey(),
    vehicleId: integer("vehicle_id").references(() => vehicles.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    type: varchar("type", { length: 64 }).notNull(),
    status: varchar("status", { length: 32 }).notNull().default("scheduled"),
    cost: text("cost"),
    scheduledDate: timestamp("scheduled_date"),
    completedDate: timestamp("completed_date"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("maintenance_vehicle_idx").on(table.vehicleId),
    index("maintenance_status_idx").on(table.status),
    index("maintenance_created_at_idx").on(table.createdAt),
  ],
);

export type MaintenanceRecord = typeof maintenanceRecords.$inferSelect;
export const insertMaintenanceRecordSchema = createInsertSchema(maintenanceRecords).omit({
  id: true,
  createdAt: true,
});
export type InsertMaintenanceRecord = z.infer<typeof insertMaintenanceRecordSchema>;

// ============================================
// INVENTORY ITEMS — Parts and supplies tracking
// ============================================

export const inventoryItems = pgTable(
  "inventory_items",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    category: varchar("category", { length: 64 }).notNull(),
    sku: varchar("sku", { length: 64 }),
    quantity: integer("quantity").notNull().default(0),
    minQuantity: integer("min_quantity").notNull().default(0),
    unit: varchar("unit", { length: 32 }).notNull().default("قطعة"),
    unitPrice: text("unit_price"),
    location: text("location"),
    notes: text("notes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("inventory_category_idx").on(table.category),
    index("inventory_active_idx").on(table.isActive),
  ],
);

export type InventoryItem = typeof inventoryItems.$inferSelect;
export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({
  id: true,
  createdAt: true,
});
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;

// ============================================
// EXPLICIT API CONTRACT TYPES
// ============================================

export type CreateTripRequest = InsertTrip;
export type TripResponse = Trip;
export type TripsListResponse = Trip[];

export type EarningsSummaryResponse = {
  totalTrips: number;
  totalEarnings: number;
  fromDate?: string;
  toDate?: string;
};

export type DriverMeResponse = Driver | null;

export type NotificationResponse = Notification;
export type NotificationsListResponse = Notification[];
export type UnreadCountResponse = { count: number };

export type MessageTemplateResponse = MessageTemplate;
export type MessageTemplatesListResponse = MessageTemplate[];

export type MessageLogResponse = MessageLog;
export type MessageLogsListResponse = MessageLog[];

export type UpdateMessageTemplateRequest = {
  enabled?: boolean;
  body?: string;
};

export type CreateOtpRequest = {
  phoneNumber: string;
};

export type VerifyOtpRequest = {
  phoneNumber: string;
  code: string;
};

export type VerifyOtpResponse = {
  ok: boolean;
};

// Used by templates
export type TemplateVariables = {
  invoiceNumber: string;
  driverName: string;
  liters?: string;
  pricePerLiter?: string;
  totalCost?: string;
  kilometers?: string;
};
