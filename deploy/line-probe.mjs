// Checks the LINE Login channel settings in the server's env WITHOUT printing them.
// The format checks are the reliable part. The token call only catches some errors:
// LINE validates the (fake) code first, so "invalid_grant" does NOT prove the secret is right.
// Run on the server:  node --env-file=C:\goodoo\goodoo.env C:\goodoo\line-probe.mjs
const { LINE_CHANNEL_ID: id = "", LINE_CHANNEL_SECRET: secret = "", LINE_CALLBACK_URL: cb = "" } = process.env;
console.log(`channel id: ${/^\d{8,12}$/.test(id) ? "numeric OK" : "NOT a numeric channel id"}`);
console.log(`secret    : ${secret ? `set, ${secret.length} chars, ${/^[0-9a-f]{32}$/i.test(secret) ? "32-hex format OK" : "unexpected format"}` : "EMPTY"}`);
const r = await fetch("https://api.line.me/oauth2/v2.1/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "authorization_code", code: "goodoo-probe-invalid", redirect_uri: cb, client_id: id, client_secret: secret }),
});
let e = {}; try { e = await r.json(); } catch (_) {}
const verdict = e.error === "invalid_client" ? "WRONG - LINE rejected the Channel ID / secret"
  : e.error === "invalid_grant" ? "code rejected as expected (secret not verified by this check)"
  : "unexpected response";
console.log(`LINE says : HTTP ${r.status} ${e.error || ""} -> ${verdict}`);
