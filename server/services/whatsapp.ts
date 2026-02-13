import { storage } from "../storage";
import type { Driver, Trip, TemplateVariables, MessageRecipient } from "@shared/schema";

// ============================================
// WhatsApp simulation module
// - Simulation-ready architecture
// - One place to later swap real provider (WhatsApp Cloud API)
// - Logs every "send" attempt for audit
// ============================================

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
}): Promise<void> {
  const templates = await storage.listMessageTemplates();

  const vars: TemplateVariables = {
    invoiceNumber: input.trip.invoiceNumber,
    driverName: input.driver.fullName,
  };

  const recipients: Array<{ type: MessageRecipient; to?: string | null }> = [
    { type: "driver", to: input.driver.phoneNumber },
    { type: "admin", to: null },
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
      // Log disabled as a sent? We'll log as queued->failed with an explanation.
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

    // Simulation: immediately mark as sent.
    await storage.addMessageLog({
      channel: "whatsapp",
      recipientType: recipient.type,
      to: recipient.to ?? null,
      templateKey,
      renderedBody: rendered,
      relatedTripId: input.trip.id,
      status: "sent",
      error: null,
    });
  }
}

// Placeholder for future webhook integration
export async function receiveWhatsAppWebhook(_payload: unknown): Promise<void> {
  // Intentionally empty for now.
  // Future: verify signature, parse delivery/read receipts, update message_logs statuses.
}
