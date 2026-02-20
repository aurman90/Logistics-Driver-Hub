import { storage } from "../storage";
import { sendWhatsApp, sendSms, isTwilioConfigured } from "./twilio";
import { db } from "../db";
import { trips } from "@shared/schema";
import { sql, eq, and, gte, lt } from "drizzle-orm";

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function generateAndSendDailySummary(): Promise<void> {
  const adminPhone = process.env.ADMIN_PHONE_NUMBER;
  if (!adminPhone) {
    console.log("[DailySummary] No ADMIN_PHONE_NUMBER set, skipping.");
    return;
  }

  if (!isTwilioConfigured()) {
    console.log("[DailySummary] Twilio not configured, skipping.");
    return;
  }

  const today = new Date();
  const dateStr = formatDate(today);
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  try {
    const report = await storage.getExpenseReport(dateStr, dateStr);

    const todayTrips = await db
      .select()
      .from(trips)
      .where(
        and(
          gte(trips.createdAt, startOfDay),
          lt(trips.createdAt, endOfDay)
        )
      );

    const pendingTrips = todayTrips.filter((t) => t.status === "pending").length;
    const approvedTrips = todayTrips.filter((t) => t.status === "approved").length;
    const rejectedTrips = todayTrips.filter((t) => t.status === "rejected").length;

    const message = buildSummaryMessage({
      date: dateStr,
      totalTrips: todayTrips.length,
      pendingTrips,
      approvedTrips,
      rejectedTrips,
      totalEarnings: report.totals.totalEarnings,
      totalFuelCost: report.totals.totalFuelCost,
      totalFuelLiters: report.totals.totalFuelLiters,
      netProfit: report.totals.netProfit,
      driverCount: report.drivers.length,
      drivers: report.drivers.slice(0, 5),
    });

    const whatsappResult = await sendWhatsApp(adminPhone, message);
    if (!whatsappResult.success) {
      await sendSms(adminPhone, message);
    }

    await storage.addMessageLog({
      channel: whatsappResult.success ? "whatsapp" : "sms",
      recipientType: "admin",
      to: adminPhone,
      templateKey: "daily_summary",
      renderedBody: message,
      relatedTripId: null,
      status: "sent",
      error: null,
    });

    console.log(`[DailySummary] Sent daily summary for ${dateStr}`);
  } catch (err) {
    console.error("[DailySummary] Failed to send:", err);

    try {
      await storage.addMessageLog({
        channel: "whatsapp",
        recipientType: "admin",
        to: adminPhone,
        templateKey: "daily_summary",
        renderedBody: "",
        relatedTripId: null,
        status: "failed",
        error: String(err),
      });
    } catch {}
  }
}

function buildSummaryMessage(data: {
  date: string;
  totalTrips: number;
  pendingTrips: number;
  approvedTrips: number;
  rejectedTrips: number;
  totalEarnings: number;
  totalFuelCost: number;
  totalFuelLiters: number;
  netProfit: number;
  driverCount: number;
  drivers: Array<{ driverName: string; totalTrips: number; totalEarnings: number; totalFuelCost: number; netProfit: number }>;
}): string {
  const lines = [
    `📊 *ملخص يومي - ${data.date}*`,
    ``,
    `🚛 *الرحلات:* ${data.totalTrips}`,
    `  ✅ معتمدة: ${data.approvedTrips}`,
    `  ⏳ معلقة: ${data.pendingTrips}`,
    `  ❌ مرفوضة: ${data.rejectedTrips}`,
    ``,
    `💰 *الإيرادات:* ${data.totalEarnings.toLocaleString()} ر.س`,
    `⛽ *الوقود:* ${data.totalFuelCost.toLocaleString()} ر.س (${data.totalFuelLiters.toLocaleString()} لتر)`,
    `📈 *صافي الربح:* ${data.netProfit.toLocaleString()} ر.س`,
    ``,
    `👤 *السائقون النشطون:* ${data.driverCount}`,
  ];

  if (data.drivers.length > 0) {
    lines.push(``);
    lines.push(`📋 *تفاصيل السائقين:*`);
    for (const d of data.drivers) {
      lines.push(`  • ${d.driverName}: ${d.totalTrips} رحلة | ${d.totalEarnings.toLocaleString()} ر.س | ربح ${d.netProfit.toLocaleString()} ر.س`);
    }
  }

  lines.push(``);
  lines.push(`— نظام Hemays اللوجستي`);

  return lines.join("\n");
}
