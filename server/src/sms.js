// SMS sender with swappable providers. Pick one with SMS_PROVIDER.
//   console     — dev only: prints the message to the server log (no SMS sent)
//   thaibulksms — ThaiBulkSMS API v2 (https://www.thaibulksms.com) — verify params against their current docs
//   twilio      — Twilio Programmable Messaging
const {
  SMS_PROVIDER = "console",
  SMS_SENDER = "GooDoo",
  THAIBULKSMS_API_KEY, THAIBULKSMS_API_SECRET,
  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM,
} = process.env;

export const smsProvider = SMS_PROVIDER;

// `to` is E.164, e.g. +66812345678
export async function sendSms(to, text) {
  if (SMS_PROVIDER === "thaibulksms") {
    if (!THAIBULKSMS_API_KEY || !THAIBULKSMS_API_SECRET) throw new Error("ThaiBulkSMS not configured");
    const msisdn = "0" + to.replace(/^\+66/, ""); // local format 08xxxxxxxx
    const r = await fetch("https://api-v2.thaibulksms.com/sms", {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${THAIBULKSMS_API_KEY}:${THAIBULKSMS_API_SECRET}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ msisdn, message: text, sender: SMS_SENDER }),
    });
    if (!r.ok) throw new Error("ThaiBulkSMS send failed: " + r.status);
    return { ok: true };
  }

  if (SMS_PROVIDER === "twilio") {
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM) throw new Error("Twilio not configured");
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: TWILIO_FROM, Body: text }),
    });
    if (!r.ok) throw new Error("Twilio send failed: " + r.status);
    return { ok: true };
  }

  // console (development)
  console.log(`[SMS:console] to ${to}: ${text}`);
  return { ok: true, console: true };
}
