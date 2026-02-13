import { storage } from "../storage";
import type { Driver, Trip, TemplateVariables, MessageRecipient } from "@shared/schema";
import { sendWhatsApp, sendSms, isTwilioConfigured } from "./twilio";

function renderTemplate(body: string, vars: TemplateVariables): string {
  return body
    .replaceAll("{{invoiceNumber}}", vars.invoiceNumber)
    .replaceAll("{{driverName}}", vars.driverName);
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
  const templates = await storage.listMessageTemplates();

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
    const templateKey = recipientToTemplateKey(recipient.type);
    const template = templates.find((t) => t.key === templateKey);

    if (!template) {
      await storage.addMessageLog({
        channel: "whatsapp",
        recipientType: recipient.type,
        to: recipient.to ?? null,
        templateKey,
        renderedBody: "",
        relatedTripId: input.trip.id,
        status: "failed",
        error: `Missing template: ${templateKey}`,
      });
      continue;
    }

    if (!template.enabled) {
      await storage.addMessageLog({
        channel: "whatsapp",
        recipientType: recipient.type,
        to: recipient.to ?? null,
        templateKey,
        renderedBody: renderTemplate(template.body, vars),
        relatedTripId: input.trip.id,
        status: "failed",
        error: "Template disabled",
      });
      continue;
    }

    const rendered = renderTemplate(template.body, vars);

    if (!recipient.to) {
      await storage.addMessageLog({
        channel: "whatsapp",
        recipientType: recipient.type,
        to: null,
        templateKey,
        renderedBody: rendered,
        relatedTripId: input.trip.id,
        status: "failed",
        error: "No phone number for recipient",
      });
      continue;
    }

    if (!isTwilioConfigured()) {
      await storage.addMessageLog({
        channel: "whatsapp",
        recipientType: recipient.type,
        to: recipient.to,
        templateKey,
        renderedBody: rendered,
        relatedTripId: input.trip.id,
        status: "failed",
        error: "Twilio not configured",
      });
      continue;
    }

    const result = await sendWhatsApp(recipient.to, rendered);

    if (!result.success) {
      const smsResult = await sendSms(recipient.to, rendered);

      await storage.addMessageLog({
        channel: smsResult.success ? "sms" : "whatsapp",
        recipientType: recipient.type,
        to: recipient.to,
        templateKey,
        renderedBody: rendered,
        relatedTripId: input.trip.id,
        status: smsResult.success ? "sent" : "failed",
        error: smsResult.success ? null : `WhatsApp: ${result.error} | SMS: ${smsResult.error}`,
      });
    } else {
      await storage.addMessageLog({
        channel: "whatsapp",
        recipientType: recipient.type,
        to: recipient.to,
        templateKey,
        renderedBody: rendered,
        relatedTripId: input.trip.id,
        status: "sent",
        error: null,
      });
    }
  }
}
