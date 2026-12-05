// Checks the ThaiBulkSMS OTP credentials in the server's env WITHOUT printing them and
// WITHOUT sending an SMS: it requests an OTP for an invalid number, so only the error comes back.
// Run on the server:  node --env-file=C:\goodoo\goodoo.env C:\goodoo\tbs-probe.mjs
const { THAIBULKSMS_API_KEY: key = "", THAIBULKSMS_API_SECRET: secret = "", SMS_PROVIDER = "" } = process.env;
console.log(`provider : ${SMS_PROVIDER}`);
console.log(`app key  : ${key ? `set, ${key.length} chars` : "EMPTY"}`);
console.log(`secret   : ${secret ? `set, ${secret.length} chars` : "EMPTY"}`);
const r = await fetch("https://otp.thaibulksms.com/v2/otp/request", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
  body: new URLSearchParams({ key, secret, msisdn: "0000000000" }),
});
let j = null; try { j = await r.json(); } catch (_) {}
const msgs = j && Array.isArray(j.errors) ? j.errors.map((e) => e.message || JSON.stringify(e)).join("; ") : JSON.stringify(j);
console.log(`OTP API  : HTTP ${r.status} code=${j && j.code} ${msgs}`);
