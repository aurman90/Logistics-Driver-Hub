import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

if (!accountSid || !authToken || !twilioPhone) {
  console.warn(
    "[Twilio] Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_PHONE_NUMBER. SMS/WhatsApp will not work.",
  );
}

const client = accountSid && authToken ? twilio(accountSid, authToken) : null;

export async function sendSms(to: string, body: string): Promise<{ success: boolean; sid?: string; error?: string }> {
  if (!client || !twilioPhone) {
    console.warn("[Twilio] Client not initialized, skipping SMS to", to);
    return { success: false, error: "Twilio not configured" };
  }

  try {
    const message = await client.messages.create({
      body,
      from: twilioPhone,
      to,
    });
    console.log(`[Twilio] SMS sent to ${to}, SID: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (err: any) {
    console.error(`[Twilio] SMS failed to ${to}:`, err?.message);
    return { success: false, error: err?.message ?? "Unknown error" };
  }
}

export async function sendWhatsApp(
  to: string,
  body: string,
): Promise<{ success: boolean; sid?: string; error?: string }> {
  if (!client || !twilioPhone) {
    console.warn("[Twilio] Client not initialized, skipping WhatsApp to", to);
    return { success: false, error: "Twilio not configured" };
  }

  const whatsappFrom = `whatsapp:${twilioPhone}`;
  const whatsappTo = `whatsapp:${to}`;

  try {
    const message = await client.messages.create({
      body,
      from: whatsappFrom,
      to: whatsappTo,
    });
    console.log(`[Twilio] WhatsApp sent to ${to}, SID: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (err: any) {
    console.error(`[Twilio] WhatsApp failed to ${to}:`, err?.message);
    return { success: false, error: err?.message ?? "Unknown error" };
  }
}

export function isTwilioConfigured(): boolean {
  return Boolean(client && twilioPhone);
}
