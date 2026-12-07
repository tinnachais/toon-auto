// Stripe Checkout for donations (no SDK: two REST calls + webhook signature check).
// Needs STRIPE_SECRET_KEY (sk_… or a restricted rk_… key with Checkout Sessions: write) and
// STRIPE_WEBHOOK_SECRET (whsec_…) in the environment; set them with deploy\set-stripe.ps1.
// Keys are never logged or returned.
import crypto from "node:crypto";

const API = "https://api.stripe.com/v1";
const cfg = () => ({ key: process.env.STRIPE_SECRET_KEY || "", whsec: process.env.STRIPE_WEBHOOK_SECRET || "" });
export const stripeConfigured = () => { const c = cfg(); return !!(c.key && c.whsec); };
export const stripeTestMode = () => /^(sk|rk)_test_/.test(cfg().key);

/** Flatten { a: { b: 1 } } into Stripe's form encoding a[b]=1. */
function form(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === "") continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") form(v, key, out); else out.append(key, String(v));
  }
  return out;
}

async function call(path, params, idempotencyKey) {
  const headers = { Authorization: `Bearer ${cfg().key}`, "Content-Type": "application/x-www-form-urlencoded" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const r = await fetch(API + path, { method: "POST", headers, body: form(params) });
  let j = {}; try { j = await r.json(); } catch (_) {}
  if (!r.ok || j.error) throw new Error(j.error?.message || `Stripe HTTP ${r.status}`);
  return j;
}

/** One-off donation in THB (whole baht). Returns { id, url } of the hosted Checkout page. */
export async function createDonationCheckout({ baht, userId, successUrl, cancelUrl }) {
  return call("/checkout/sessions", {
    mode: "payment",
    submit_type: "donate",
    locale: "th",
    line_items: { 0: { quantity: 1, price_data: { currency: "thb", unit_amount: baht * 100, product_data: { name: "สนับสนุน GooDoo" } } } },
    success_url: successUrl,
    cancel_url: cancelUrl,
    client_reference_id: userId || undefined,
    metadata: { purpose: "goodoo_donation", user_id: userId || undefined },
    // Card statements read "<shortened descriptor>* GOODOO" when the account has a shortened descriptor set.
    payment_intent_data: { description: "GooDoo donation", statement_descriptor_suffix: "GOODOO", metadata: { user_id: userId || undefined } },
  }, crypto.randomUUID());
}

/**
 * Verify a webhook (Stripe-Signature: t=…,v1=…) against the raw request body.
 * Returns the parsed event, or throws.
 */
export function verifyWebhook(rawBody, header, toleranceSec = 300) {
  const { whsec } = cfg();
  if (!whsec) throw new Error("webhook secret not set");
  const parts = {};
  for (const kv of String(header || "").split(",")) {
    const [k, v] = kv.split("=");
    if (k && v) (parts[k.trim()] ||= []).push(v.trim());
  }
  const t = Number(parts.t?.[0]);
  if (!t || !parts.v1?.length) throw new Error("bad signature header");
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) throw new Error("timestamp outside tolerance");
  const want = crypto.createHmac("sha256", whsec).update(`${t}.`).update(rawBody).digest();
  const ok = parts.v1.some((sig) => {
    const got = Buffer.from(sig, "hex");
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
  if (!ok) throw new Error("signature mismatch");
  return JSON.parse(rawBody.toString("utf8"));
}
