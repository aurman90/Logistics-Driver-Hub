import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;
const whatsappPhone = process.env.TWILIO_WHATSAPP_NUMBER || "+14155238886";
const verifySid = process.env.TWILIO_VERIFY_SERVICE_SID;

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

  const whatsappFrom = `whatsapp:${whatsappPhone}`;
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

export async function sendVerifyOtp(
  to: string,
  channel: "whatsapp" | "sms" = "whatsapp",
): Promise<{ success: boolean; status?: string; error?: string }> {
  if (!client || !verifySid) {
    console.warn("[Twilio Verify] Not configured, skipping OTP to", to);
    return { success: false, error: "Twilio Verify not configured" };
  }

  try {
    const verification = await client.verify.v2
      .services(verifySid)
      .verifications.create({ to, channel });
    console.log(`[Twilio Verify] OTP sent to ${to} via ${channel}, status: ${verification.status}`);
    return { success: true, status: verification.status };
  } catch (err: any) {
    console.error(`[Twilio Verify] OTP send failed to ${to} via ${channel}:`, err?.message);
    return { success: false, error: err?.message ?? "Unknown error" };
  }
}

export async function checkVerifyOtp(
  to: string,
  code: string,
): Promise<{ success: boolean; status?: string; error?: string }> {
  if (!client || !verifySid) {
    console.warn("[Twilio Verify] Not configured, skipping check for", to);
    return { success: false, error: "Twilio Verify not configured" };
  }

  try {
    const check = await client.verify.v2
      .services(verifySid)
      .verificationChecks.create({ to, code });
    console.log(`[Twilio Verify] Check for ${to}: ${check.status}`);
    return { success: check.status === "approved", status: check.status };
  } catch (err: any) {
    console.error(`[Twilio Verify] Check failed for ${to}:`, err?.message);
    return { success: false, error: err?.message ?? "Unknown error" };
  }
}

export function isVerifyConfigured(): boolean {
  const configured = Boolean(client && verifySid && verifySid.length > 0);
  if (verifySid && !verifySid.startsWith("VA")) {
    console.warn(`[Twilio Verify] Service SID "${verifySid.substring(0, 4)}..." does not start with "VA". Attempting to use it anyway.`);
  }
  return configured;
}

export function isTwilioConfigured(): boolean {
  return Boolean(client && twilioPhone);
}
