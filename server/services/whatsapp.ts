import { storage } from "../storage";
import type { Driver, Trip, FuelRecord, TemplateVariables, MessageRecipient } from "@shared/schema";
import { sendWhatsApp, sendSms, isTwilioConfigured } from "./twilio";

function renderTemplate(body: string, vars: TemplateVariables): string {
  let result = body
    .replaceAll("{{invoiceNumber}}", vars.invoiceNumber)
    .replaceAll("{{driverName}}", vars.driverName);
  if (vars.liters) result = result.replaceAll("{{liters}}", vars.liters);
  if (vars.pricePerLiter) result = result.replaceAll("{{pricePerLiter}}", vars.pricePerLiter);
  if (vars.totalCost) result = result.replaceAll("{{totalCost}}", vars.totalCost);
  if (vars.kilometers) result = result.replaceAll("{{kilometers}}", vars.kilometers);
  return result;
}

async function sendAndLog(
  to: string,
  rendered: string,
  recipientType: MessageRecipient,
  templateKey: string,
  relatedTripId: number | null,
): Promise<void> {
  const result = await sendWhatsApp(to, rendered);

  if (!result.success) {
    const smsResult = await sendSms(to, rendered);
    await storage.addMessageLog({
      channel: smsResult.success ? "sms" : "whatsapp",
      recipientType,
      to,
      templateKey,
      renderedBody: rendered,
      relatedTripId,
      status: smsResult.success ? "sent" : "failed",
      error: smsResult.success ? null : `WhatsApp: ${result.error} | SMS: ${smsResult.error}`,
    });
  } else {
    await storage.addMessageLog({
      channel: "whatsapp",
      recipientType,
      to,
      templateKey,
      renderedBody: rendered,
      relatedTripId,
      status: "sent",
      error: null,
    });
  }
}

async function sendTemplateMessage(opts: {
  templateKey: string;
  recipientType: MessageRecipient;
  to: string | null | undefined;
  vars: TemplateVariables;
  relatedTripId: number | null;
}): Promise<void> {
  const templates = await storage.listMessageTemplates();
  const template = templates.find((t) => t.key === opts.templateKey);

  if (!template) {
    await storage.addMessageLog({
      channel: "whatsapp",
      recipientType: opts.recipientType,
      to: opts.to ?? null,
      templateKey: opts.templateKey,
      renderedBody: "",
      relatedTripId: opts.relatedTripId,
      status: "failed",
      error: `Missing template: ${opts.templateKey}`,
    });
    return;
  }

  if (!template.enabled) {
    await storage.addMessageLog({
      channel: "whatsapp",
      recipientType: opts.recipientType,
      to: opts.to ?? null,
      templateKey: opts.templateKey,
      renderedBody: renderTemplate(template.body, opts.vars),
      relatedTripId: opts.relatedTripId,
      status: "failed",
      error: "Template disabled",
    });
    return;
  }

  const rendered = renderTemplate(template.body, opts.vars);

  if (!opts.to) {
    await storage.addMessageLog({
      channel: "whatsapp",
      recipientType: opts.recipientType,
      to: null,
      templateKey: opts.templateKey,
      renderedBody: rendered,
      relatedTripId: opts.relatedTripId,
      status: "failed",
      error: "No phone number for recipient",
    });
    return;
  }

  if (!isTwilioConfigured()) {
    await storage.addMessageLog({
      channel: "whatsapp",
      recipientType: opts.recipientType,
      to: opts.to,
      templateKey: opts.templateKey,
      renderedBody: rendered,
      relatedTripId: opts.relatedTripId,
      status: "failed",
      error: "Twilio not configured",
    });
    return;
  }

  await sendAndLog(opts.to, rendered, opts.recipientType, opts.templateKey, opts.relatedTripId);
}

function recipientToTemplateKey(recipient: MessageRecipient): string {
  if (recipient === "driver") return "driver_trip_saved";
  if (recipient === "admin") return "admin_trip_saved";
  return "customer_trip_saved";
}

export async function sendTripSavedMessages(input: {
  trip: Trip;
  driver: Driver;
  notifyCustomer: boolean;
  adminPhoneNumber?: string;
}): Promise<void> {
  const vars: TemplateVariables = {
    invoiceNumber: input.trip.invoiceNumber,
    driverName: input.driver.fullName,
  };

  const recipients: Array<{ type: MessageRecipient; to?: string | null }> = [
    { type: "driver", to: input.driver.phoneNumber },
    { type: "admin", to: input.adminPhoneNumber ?? null },
  ];

  if (input.notifyCustomer) {
    recipients.push({ type: "customer", to: input.trip.customerPhoneNumber });
  }

  for (const recipient of recipients) {
    await sendTemplateMessage({
      templateKey: recipientToTemplateKey(recipient.type),
      recipientType: recipient.type,
      to: recipient.to,
      vars,
      relatedTripId: input.trip.id,
    });
  }
}

export async function sendFuelRecordMessages(input: {
  fuelRecord: FuelRecord;
  driver: Driver;
  adminPhoneNumber?: string;
}): Promise<void> {
  const vars: TemplateVariables = {
    invoiceNumber: "",
    driverName: input.driver.fullName,
    liters: input.fuelRecord.liters,
    pricePerLiter: input.fuelRecord.pricePerLiter,
    totalCost: input.fuelRecord.totalCost ?? undefined,
    kilometers: input.fuelRecord.kilometers,
  };

  const recipients: Array<{ type: MessageRecipient; to?: string | null }> = [
    { type: "driver", to: input.driver.phoneNumber },
    { type: "admin", to: input.adminPhoneNumber ?? null },
  ];

  for (const recipient of recipients) {
    const templateKey = recipient.type === "driver" ? "driver_fuel_saved" : "admin_fuel_saved";
    await sendTemplateMessage({
      templateKey,
      recipientType: recipient.type,
      to: recipient.to,
      vars,
      relatedTripId: null,
    });
  }
}
