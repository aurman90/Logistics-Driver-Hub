import { z } from "zod";
import {
  insertTripSchema,
  insertFuelRecordSchema,
  insertVehicleSchema,
  insertMessageTemplateSchema,
  insertMaintenanceRecordSchema,
  insertInventoryItemSchema,
  messageTemplates,
  messageLogs,
  trips,
  drivers,
  notifications,
  activityLogs,
  fuelRecords,
  vehicles,
  maintenanceRecords,
  inventoryItems,
} from "./schema";
import { users } from "./models/auth";

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// ============================================
// COMMON SCHEMAS
// ============================================
const phoneSchema = z
  .string()
  .min(7)
  .max(32)
  .regex(/^[+0-9\s-]+$/);

// ============================================
// API CONTRACT
// ============================================
export const api = {
  auth: {
    currentUser: {
      method: "GET" as const,
      path: "/api/auth/user" as const,
      responses: {
        200: z.any(),
        401: errorSchemas.unauthorized,
      },
    },
  },

  driver: {
    // Simulation OTP endpoints for driver mobile login
    requestOtp: {
      method: "POST" as const,
      path: "/api/driver/auth/otp/request" as const,
      input: z.object({ phoneNumber: phoneSchema }),
      responses: {
        200: z.object({ ok: z.literal(true) }),
        400: errorSchemas.validation,
      },
    },
    verifyOtp: {
      method: "POST" as const,
      path: "/api/driver/auth/otp/verify" as const,
      input: z.object({ phoneNumber: phoneSchema, code: z.string().min(6).max(8) }),
      responses: {
        200: z.object({ ok: z.boolean() }),
        400: errorSchemas.validation,
      },
    },

    logout: {
      method: "POST" as const,
      path: "/api/driver/auth/logout" as const,
      responses: {
        200: z.object({ ok: z.literal(true) }),
      },
    },

    me: {
      method: "GET" as const,
      path: "/api/driver/me" as const,
      responses: {
        200: z.custom<typeof drivers.$inferSelect>().nullable(),
        401: errorSchemas.unauthorized,
      },
    },

    trips: {
      listMine: {
        method: "GET" as const,
        path: "/api/driver/trips" as const,
        input: z
          .object({
            limit: z.coerce.number().int().min(1).max(200).optional(),
            cursor: z.coerce.number().int().min(0).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof trips.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/driver/trips" as const,
        input: insertTripSchema.omit({ status: true, reviewedBy: true, reviewedAt: true }).extend({
          fareAmount: z.coerce.number().int().min(0).default(0),
          tripDate: z.coerce.date().optional(),
        }),
        responses: {
          201: z.custom<typeof trips.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
      earningsSummary: {
        method: "GET" as const,
        path: "/api/driver/earnings" as const,
        input: z
          .object({
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
          })
          .optional(),
        responses: {
          200: z.object({
            totalTrips: z.number().int(),
            totalEarnings: z.number().int(),
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
          }),
          401: errorSchemas.unauthorized,
        },
      },
    },

    fuel: {
      listMine: {
        method: "GET" as const,
        path: "/api/driver/fuel" as const,
        input: z
          .object({
            limit: z.coerce.number().int().min(1).max(200).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof fuelRecords.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/driver/fuel" as const,
        input: insertFuelRecordSchema.omit({ driverId: true, totalCost: true }),
        responses: {
          201: z.custom<typeof fuelRecords.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
    },

    notifications: {
      listMine: {
        method: "GET" as const,
        path: "/api/driver/notifications" as const,
        input: z
          .object({
            limit: z.coerce.number().int().min(1).max(200).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof notifications.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      markRead: {
        method: "POST" as const,
        path: "/api/driver/notifications/:id/read" as const,
        responses: {
          200: z.custom<typeof notifications.$inferSelect>(),
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
      unreadCount: {
        method: "GET" as const,
        path: "/api/driver/notifications/unread-count" as const,
        responses: {
          200: z.object({ count: z.number().int() }),
          401: errorSchemas.unauthorized,
        },
      },
    },
  },

  admin: {
    messageTemplates: {
      list: {
        method: "GET" as const,
        path: "/api/admin/message-templates" as const,
        responses: {
          200: z.array(z.custom<typeof messageTemplates.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      update: {
        method: "PATCH" as const,
        path: "/api/admin/message-templates/:key" as const,
        input: insertMessageTemplateSchema
          .pick({ enabled: true, body: true })
          .partial()
          .extend({
            enabled: z.coerce.boolean().optional(),
          }),
        responses: {
          200: z.custom<typeof messageTemplates.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },

    messageLogs: {
      list: {
        method: "GET" as const,
        path: "/api/admin/message-logs" as const,
        input: z
          .object({
            limit: z.coerce.number().int().min(1).max(500).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof messageLogs.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
    },

    drivers: {
      list: {
        method: "GET" as const,
        path: "/api/admin/drivers" as const,
        responses: {
          200: z.array(z.custom<typeof drivers.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/admin/drivers" as const,
        input: z.object({
          fullName: z.string().min(2),
          phoneNumber: z.string().min(7).max(32).regex(/^[+0-9\s-]+$/),
          isActive: z.boolean().default(true),
        }),
        responses: {
          201: z.custom<typeof drivers.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
      update: {
        method: "PATCH" as const,
        path: "/api/admin/drivers/:id" as const,
        input: z.object({
          fullName: z.string().min(2).optional(),
          phoneNumber: z.string().min(7).max(32).regex(/^[+0-9\s-]+$/).optional(),
          isActive: z.boolean().optional(),
        }),
        responses: {
          200: z.custom<typeof drivers.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },

    notifications: {
      list: {
        method: "GET" as const,
        path: "/api/admin/notifications" as const,
        input: z
          .object({
            limit: z.coerce.number().int().min(1).max(500).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof notifications.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
    },

    users: {
      list: {
        method: "GET" as const,
        path: "/api/admin/users" as const,
        responses: {
          200: z.array(z.custom<typeof users.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      updateRole: {
        method: "PATCH" as const,
        path: "/api/admin/users/:id/role" as const,
        input: z.object({
          role: z.enum(["super_admin", "supervisor", "accountant"]),
        }),
        responses: {
          200: z.custom<typeof users.$inferSelect>(),
          401: errorSchemas.unauthorized,
          403: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },

    myPermissions: {
      method: "GET" as const,
      path: "/api/admin/my-permissions" as const,
      responses: {
        200: z.object({
          role: z.string(),
          permissions: z.array(z.string()),
        }),
        401: errorSchemas.unauthorized,
      },
    },

    activityLogs: {
      list: {
        method: "GET" as const,
        path: "/api/admin/activity-logs" as const,
        input: z
          .object({
            limit: z.coerce.number().int().min(1).max(500).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof activityLogs.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
    },

    vehicles: {
      list: {
        method: "GET" as const,
        path: "/api/admin/vehicles" as const,
        responses: {
          200: z.array(z.custom<typeof vehicles.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/admin/vehicles" as const,
        input: insertVehicleSchema.omit({ isActive: true }).extend({
          plateNumber: z.string().min(2).max(32),
          type: z.string().min(2).max(64),
          model: z.string().max(64).optional(),
          year: z.coerce.number().int().min(1990).max(2030).optional(),
          driverId: z.coerce.number().int().nullable().optional(),
        }),
        responses: {
          201: z.custom<typeof vehicles.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
      update: {
        method: "PATCH" as const,
        path: "/api/admin/vehicles/:id" as const,
        input: z.object({
          plateNumber: z.string().min(2).max(32).optional(),
          type: z.string().min(2).max(64).optional(),
          model: z.string().max(64).optional(),
          year: z.coerce.number().int().min(1990).max(2030).optional(),
          driverId: z.coerce.number().int().nullable().optional(),
          isActive: z.boolean().optional(),
        }),
        responses: {
          200: z.custom<typeof vehicles.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },

    tripApprovals: {
      list: {
        method: "GET" as const,
        path: "/api/admin/trips" as const,
        input: z
          .object({
            status: z.enum(["pending", "approved", "rejected"]).optional(),
            limit: z.coerce.number().int().min(1).max(500).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof trips.$inferSelect & { driverName?: string }>()),
          401: errorSchemas.unauthorized,
        },
      },
      updateStatus: {
        method: "PATCH" as const,
        path: "/api/admin/trips/:id/status" as const,
        input: z.object({
          status: z.enum(["approved", "rejected"]),
        }),
        responses: {
          200: z.custom<typeof trips.$inferSelect>(),
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },

    expenseReport: {
      get: {
        method: "GET" as const,
        path: "/api/admin/expense-report" as const,
        input: z
          .object({
            fromDate: z.string().optional(),
            toDate: z.string().optional(),
            driverId: z.coerce.number().int().optional(),
          })
          .optional(),
        responses: {
          200: z.object({
            drivers: z.array(z.object({
              driverId: z.number(),
              driverName: z.string(),
              totalTrips: z.number(),
              totalEarnings: z.number(),
              totalFuelCost: z.number(),
              totalFuelLiters: z.number(),
              netProfit: z.number(),
            })),
            totals: z.object({
              totalTrips: z.number(),
              totalEarnings: z.number(),
              totalFuelCost: z.number(),
              totalFuelLiters: z.number(),
              netProfit: z.number(),
            }),
          }),
          401: errorSchemas.unauthorized,
        },
      },
    },

    maintenance: {
      list: {
        method: "GET" as const,
        path: "/api/admin/maintenance" as const,
        input: z
          .object({
            status: z.string().optional(),
            vehicleId: z.coerce.number().int().optional(),
            limit: z.coerce.number().int().min(1).max(500).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof maintenanceRecords.$inferSelect & { vehiclePlate?: string }>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/admin/maintenance" as const,
        input: insertMaintenanceRecordSchema.extend({
          vehicleId: z.coerce.number().int().nullable().optional(),
          cost: z.string().optional(),
          scheduledDate: z.coerce.date().optional(),
          completedDate: z.coerce.date().optional(),
        }),
        responses: {
          201: z.custom<typeof maintenanceRecords.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
      update: {
        method: "PATCH" as const,
        path: "/api/admin/maintenance/:id" as const,
        input: z.object({
          title: z.string().min(1).optional(),
          description: z.string().optional(),
          type: z.string().optional(),
          status: z.enum(["scheduled", "in_progress", "completed", "cancelled"]).optional(),
          cost: z.string().optional(),
          vehicleId: z.coerce.number().int().nullable().optional(),
          scheduledDate: z.coerce.date().optional(),
          completedDate: z.coerce.date().optional(),
          notes: z.string().optional(),
        }),
        responses: {
          200: z.custom<typeof maintenanceRecords.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },

    inventory: {
      list: {
        method: "GET" as const,
        path: "/api/admin/inventory" as const,
        input: z
          .object({
            category: z.string().optional(),
            limit: z.coerce.number().int().min(1).max(500).optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<typeof inventoryItems.$inferSelect>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/admin/inventory" as const,
        input: insertInventoryItemSchema.extend({
          quantity: z.coerce.number().int().min(0).default(0),
          minQuantity: z.coerce.number().int().min(0).default(0),
          unitPrice: z.string().optional(),
        }),
        responses: {
          201: z.custom<typeof inventoryItems.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
      update: {
        method: "PATCH" as const,
        path: "/api/admin/inventory/:id" as const,
        input: z.object({
          name: z.string().min(1).optional(),
          category: z.string().optional(),
          sku: z.string().optional(),
          quantity: z.coerce.number().int().min(0).optional(),
          minQuantity: z.coerce.number().int().min(0).optional(),
          unit: z.string().optional(),
          unitPrice: z.string().optional(),
          location: z.string().optional(),
          notes: z.string().optional(),
          isActive: z.boolean().optional(),
        }),
        responses: {
          200: z.custom<typeof inventoryItems.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },
  },
};

// REQUIRED: buildUrl helper
export function buildUrl(
  path: string,
  params?: Record<string, string | number>,
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// ============================================
// TYPE HELPERS — Infer types from schemas
// ============================================
export type RequestOtpInput = z.infer<typeof api.driver.requestOtp.input>;
export type VerifyOtpInput = z.infer<typeof api.driver.verifyOtp.input>;

export type DriverMeResponse = z.infer<typeof api.driver.me.responses[200]>;

export type DriverTripsListResponse = z.infer<
  typeof api.driver.trips.listMine.responses[200]
>;
export type DriverTripCreateInput = z.infer<typeof api.driver.trips.create.input>;
export type DriverTripCreateResponse = z.infer<
  typeof api.driver.trips.create.responses[201]
>;
export type EarningsSummaryResponse = z.infer<
  typeof api.driver.trips.earningsSummary.responses[200]
>;

export type DriverNotificationsListResponse = z.infer<
  typeof api.driver.notifications.listMine.responses[200]
>;
export type UnreadCountResponse = z.infer<
  typeof api.driver.notifications.unreadCount.responses[200]
>;

export type MessageTemplatesListResponse = z.infer<
  typeof api.admin.messageTemplates.list.responses[200]
>;
export type UpdateMessageTemplateInput = z.infer<
  typeof api.admin.messageTemplates.update.input
>;

export type MessageLogsListResponse = z.infer<
  typeof api.admin.messageLogs.list.responses[200]
>;

export type AdminNotificationsListResponse = z.infer<
  typeof api.admin.notifications.list.responses[200]
>;

export type AdminDriversListResponse = z.infer<typeof api.admin.drivers.list.responses[200]>;
export type AdminDriverCreateInput = z.infer<typeof api.admin.drivers.create.input>;
export type AdminDriverUpdateInput = z.infer<typeof api.admin.drivers.update.input>;

export type AdminUsersListResponse = z.infer<typeof api.admin.users.list.responses[200]>;
export type AdminUserUpdateRoleInput = z.infer<typeof api.admin.users.updateRole.input>;

export type AdminActivityLogsListResponse = z.infer<typeof api.admin.activityLogs.list.responses[200]>;
