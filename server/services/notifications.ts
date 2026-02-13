import { storage } from "../storage";
import type { Driver, Trip } from "@shared/schema";

// ============================================
// Smart notification engine
// - Central place to trigger notifications
// - Can be extended with schedulers (monthly payroll) later
// ============================================

export async function notifyNewTrip(input: { trip: Trip; driver: Driver }): Promise<void> {
  await storage.addNotification({
    type: "new_trip",
    severity: "success",
    title: "تم تسجيل رحلة جديدة",
    message: `رقم الفاتورة: ${input.trip.invoiceNumber}`,
    driverId: input.driver.id,
    tripId: input.trip.id,
  });

  await storage.addNotification({
    type: "new_trip",
    severity: "info",
    title: "رحلة جديدة (لوحة الإدارة)",
    message: `تم تسجيل رحلة جديدة بواسطة ${input.driver.fullName}`,
    driverId: null,
    tripId: input.trip.id,
  });
}
