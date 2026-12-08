// Sign in with Apple for the iOS app (App Store guideline 4.8: an app that offers LINE login must
// also offer an equivalent private login).
//
// The iPhone app runs Apple's native sign-in sheet and hands the result to the web page, which
// posts it to /auth/apple. Here the identity token is checked against Apple's public keys.
//
// Optional, for account deletion (guideline 5.1.1(v): revoke the Apple token when the user deletes
// their account): APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY (the .p8 key from
// developer.apple.com → Keys, with "Sign in with Apple" ticked). Without them sign-in still works;
// only the token exchange/revoke is skipped.
import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const {
  APPLE_BUNDLE_ID = "tv.goodoo.app",
  APPLE_TEAM_ID = "",
  APPLE_KEY_ID = "",
  APPLE_PRIVATE_KEY = "",
  APPLE_KEYS_URL = "https://appleid.apple.com/auth/keys",
} = process.env;

const ISSUER = "https://appleid.apple.com";
export const revokeConfigured = !!(APPLE_TEAM_ID && APPLE_KEY_ID && APPLE_PRIVATE_KEY);

/* ---------- Apple's public keys (JWKS), cached ---------- */
let keys = null, keysAt = 0;
async function appleKey(kid) {
  const fresh = Date.now() - keysAt < 3600_000;
  if (!keys || !fresh || !keys.some((k) => k.kid === kid)) {
    const r = await fetch(APPLE_KEYS_URL);
    if (!r.ok) throw new Error(`apple_keys_${r.status}`);
    keys = (await r.json()).keys || [];
    keysAt = Date.now();
  }
  const jwk = keys.find((k) => k.kid === kid);
  if (!jwk) throw new Error("apple_key_not_found");
  return crypto.createPublicKey({ key: jwk, format: "jwk" });
}

/**
 * Checks an identity token from the iOS app. Returns { sub, email, emailVerified, privateEmail }.
 * [nonce] must match the nonce the server handed out for this sign-in (stops replayed tokens).
 */
export async function verifyIdentityToken(token, nonce) {
  const head = jwt.decode(String(token || ""), { complete: true })?.header;
  if (!head?.kid) throw new Error("bad_token");
  const key = await appleKey(head.kid);
  const p = jwt.verify(token, key, { algorithms: ["RS256"], issuer: ISSUER, audience: APPLE_BUNDLE_ID });
  if (!nonce || p.nonce !== nonce) throw new Error("nonce_mismatch");
  if (!p.sub) throw new Error("bad_token");
  const flag = (v) => v === true || v === "true";
  return { sub: p.sub, email: p.email || null, emailVerified: flag(p.email_verified), privateEmail: flag(p.is_private_email) };
}

/* ---------- Token exchange / revoke (needs the .p8 key) ---------- */
function clientSecret() {
  const key = APPLE_PRIVATE_KEY.replace(/\\n/g, "\n");
  return jwt.sign({}, key, {
    algorithm: "ES256", keyid: APPLE_KEY_ID, issuer: APPLE_TEAM_ID, subject: APPLE_BUNDLE_ID,
    audience: ISSUER, expiresIn: "5m",
  });
}

/** Swaps the one-time authorization code for a refresh token (kept only to revoke it later). */
export async function refreshTokenFor(code) {
  if (!revokeConfigured || !code) return null;
  const r = await fetch(`${ISSUER}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code: String(code),
      client_id: APPLE_BUNDLE_ID, client_secret: clientSecret() }),
  });
  if (!r.ok) throw new Error(`apple_token_${r.status}`);
  return (await r.json()).refresh_token || null;
}

/** Tells Apple the user deleted their account, so GooDoo disappears from their Apple ID. */
export async function revoke(refreshToken) {
  if (!revokeConfigured || !refreshToken) return false;
  const r = await fetch(`${ISSUER}/auth/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token: refreshToken, token_type_hint: "refresh_token",
      client_id: APPLE_BUNDLE_ID, client_secret: clientSecret() }),
  });
  if (!r.ok) throw new Error(`apple_revoke_${r.status}`);
  return true;
}
