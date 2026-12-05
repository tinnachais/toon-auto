// SMS / OTP providers. Pick one with SMS_PROVIDER.
//   console         — dev only: prints the message to the server log (no SMS sent)
//   thaibulksms-otp — ThaiBulkSMS OTP API: THEY generate, send and verify the code.
//                     Uses the OTP app's "App Key / App Secret" (THAIBULKSMS_API_KEY / _SECRET).
//                     https://otp.thaibulksms.com/v2/otp/request | /v2/otp/verify (form body: key, secret, ...)
//   thaibulksms     — ThaiBulkSMS SMS API (Basic auth with the account's API Key / API Secret); we send our own code
//   twilio          — Twilio Programmable Messaging
const {
  SMS_PROVIDER = "console",
  SMS_SENDER = "GooDoo",
  THAIBULKSMS_API_KEY, THAIBULKSMS_API_SECRET,
  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM,
} = process.env;

export const smsProvider = SMS_PROVIDER;
// true when the provider creates & checks the code itself (we only keep its token)
export const providerManagedOtp = SMS_PROVIDER === "thaibulksms-otp";

const TBS_OTP = "https://otp.thaibulksms.com/v2/otp";
const localThai = (e164) => "0" + e164.replace(/^\+66/, "");   // 08xxxxxxxx
const tbsErr = (j) => (j && Array.isArray(j.errors) ? j.errors.map((e) => e.message || e.code || JSON.stringify(e)).join("; ") : "") || (j && j.code) || "";

async function tbsPost(path, fields) {
  if (!THAIBULKSMS_API_KEY || !THAIBULKSMS_API_SECRET) throw new Error("ThaiBulkSMS OTP not configured");
  const r = await fetch(`${TBS_OTP}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ key: THAIBULKSMS_API_KEY, secret: THAIBULKSMS_API_SECRET, ...fields }),
  });
  let j = null; try { j = await r.json(); } catch (_) {}
  return { status: r.status, ok: r.ok && j && j.status === "success", body: j };
}

// -> { token, refno }   (ThaiBulkSMS texts the code to the user)
export async function providerOtpRequest(e164) {
  const r = await tbsPost("request", { msisdn: localThai(e164) });
  if (!r.ok || !r.body.token) throw new Error(`ThaiBulkSMS OTP request failed: HTTP ${r.status} ${tbsErr(r.body)}`);
  return { token: r.body.token, refno: r.body.refno || "" };
}

// -> { ok: true } | { ok: false, expired: bool, detail }
export async function providerOtpVerify(token, pin) {
  const r = await tbsPost("verify", { token, pin });
  if (r.ok) return { ok: true };
  const detail = `HTTP ${r.status} ${tbsErr(r.body)}`;
  return { ok: false, expired: /expire/i.test(detail), detail };
}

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
