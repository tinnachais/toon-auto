// GooDoo backend — LINE login, usage monitoring, admin announcements.
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as DB from "./db.js";
import { sendSms, smsProvider, providerManagedOtp, providerOtpRequest, providerOtpVerify } from "./sms.js";
import * as FB from "./facebook.js";
import * as Stripe from "./stripe.js";
import * as Apple from "./apple.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..", ".."); // repo root (the PWA)

const {
  PORT = 8080,
  JWT_SECRET = "dev-insecure-secret-change-me",
  LINE_CHANNEL_ID,
  LINE_CHANNEL_SECRET,
  LINE_CALLBACK_URL,
  APP_BASE_URL = "",
  DEV_LOGIN = "",
  LINE_REQUEST_EMAIL = "",   // set to 1 only after LINE approves "Email address permission"
  REQUIRE_PHONE = "1",       // 1 = users must verify a mobile number (SMS OTP) before using the app
  APPLE_REQUIRE_PHONE = "0", // Apple accounts are already verified by Apple (2FA with a phone); 1 = ask for OTP too
  NODE_ENV = "development",
} = process.env;
const requirePhone = REQUIRE_PHONE !== "0";
const isAppleId = (id) => String(id).startsWith("apple_");
const phoneRequiredFor = (id) => requirePhone && (!isAppleId(id) || APPLE_REQUIRE_PHONE === "1");

const PROD = NODE_ENV === "production";
const COOKIE = "goodoo_session";
const lineConfigured = !!(LINE_CHANNEL_ID && LINE_CHANNEL_SECRET && LINE_CALLBACK_URL);

const app = express();
app.set("trust proxy", 1);

// Stripe webhook: needs the exact raw body for the signature, so it is mounted before express.json.
// In the Stripe Dashboard send checkout.session.completed, .async_payment_succeeded and .async_payment_failed.
app.post("/api/stripe/webhook", express.raw({ type: "*/*", limit: "256kb" }), (req, res) => {
  let ev;
  try { ev = Stripe.verifyWebhook(req.body, req.get("stripe-signature")); }
  catch (e) { console.warn("[stripe] webhook rejected:", e.message); return res.status(400).json({ error: "bad_signature" }); }
  const cs = ev.data?.object;
  const status = {
    "checkout.session.completed": cs?.payment_status === "paid" ? "paid" : "pending",
    "checkout.session.async_payment_succeeded": "paid",
    "checkout.session.async_payment_failed": "failed",
    "checkout.session.expired": "failed",
  }[ev.type];
  if (status && cs?.object === "checkout.session" && cs.metadata?.purpose === "goodoo_donation") {
    try {
      const d = DB.recordDonation({ sessionId: cs.id, userId: cs.client_reference_id || cs.metadata?.user_id || null,
        amount: cs.amount_total, currency: cs.currency, status, livemode: ev.livemode });
      console.log(`[stripe] donation ${cs.id.slice(0, 14)}… ${d.status} ${d.amount / 100} ${d.currency}`);
    } catch (e) { console.error("[stripe] record:", e.message); return res.status(500).json({ error: "record_failed" }); }
  }
  res.json({ received: true });
});

app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());

/* ---------- Session helpers ---------- */
function issueSession(res, user) {
  const token = jwt.sign(
    { sub: user.id, name: user.display_name, admin: !!user.is_admin },
    JWT_SECRET, { expiresIn: "30d" }
  );
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: PROD,
    maxAge: 30 * 24 * 3600 * 1000, path: "/",
  });
}
function readSession(req) {
  const t = req.cookies?.[COOKIE];
  if (!t) return null;
  try { return jwt.verify(t, JWT_SECRET); } catch (_) { return null; }
}
function requireAuth(req, res, next) {
  const s = readSession(req);
  if (!s) return res.status(401).json({ error: "unauthorized" });
  req.userId = s.sub;
  next();
}
/* ---------- Admin accounts (username/password, separate from LINE users) ---------- */
const ADMIN_COOKIE = "goodoo_admin";
const SCRYPT = { N: 16384, r: 8, p: 1 };
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${crypto.scryptSync(pw, salt, 64, SCRYPT).toString("hex")}`;
}
function verifyPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored || "").split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const h = crypto.scryptSync(String(pw), Buffer.from(saltHex, "hex"), 64, SCRYPT);
  const want = Buffer.from(hashHex, "hex");
  return h.length === want.length && crypto.timingSafeEqual(h, want);
}
const pwOk = (pw) => typeof pw === "string" && pw.length >= 10 && pw.length <= 200;
const usernameOk = (u) => typeof u === "string" && /^[a-zA-Z0-9._-]{3,40}$/.test(u);
// Session is tied to the password hash, so changing/resetting a password logs out old sessions.
const pwTag = (hash) => crypto.createHash("sha256").update(String(hash)).digest("hex").slice(0, 12);

function issueAdminSession(res, admin) {
  const token = jwt.sign({ aid: admin.id, pv: pwTag(admin.password_hash) }, JWT_SECRET, { expiresIn: "12h" });
  res.cookie(ADMIN_COOKIE, token, { httpOnly: true, sameSite: "strict", secure: PROD, maxAge: 12 * 3600 * 1000, path: "/" });
}
function currentAdmin(req) {
  const t = req.cookies?.[ADMIN_COOKIE];
  if (!t) return null;
  let s; try { s = jwt.verify(t, JWT_SECRET); } catch (_) { return null; }
  const a = DB.getAdmin(s.aid);
  if (!a || !a.active || pwTag(a.password_hash) !== s.pv) return null;
  return { ...a, perms: DB.rolePerms(a.role_id) };
}
const publicAdmin = (a) => ({ id: a.id, username: a.username, displayName: a.display_name, roleId: a.role_id, role: a.role_name, perms: a.perms, mustChangePassword: !!a.must_change_pw });
// perm === null: any signed-in admin (used by change-password, which must work while must_change_pw is set)
function requirePerm(perm) {
  return (req, res, next) => {
    const a = currentAdmin(req);
    if (!a) return res.status(401).json({ error: "unauthorized" });
    if (perm !== null && a.must_change_pw) return res.status(403).json({ error: "must_change_password" });
    if (perm && !a.perms.includes(perm)) return res.status(403).json({ error: "forbidden" });
    req.admin = a;
    next();
  };
}

// Brute-force guard: 5 failures per user+IP (or 20 per IP) -> 15 min lock.
const loginFails = new Map();
function loginLocked(key) { const f = loginFails.get(key); return f && f.until > Date.now(); }
function loginFailed(key, max) {
  const f = loginFails.get(key) || { n: 0, until: 0 };
  f.n += 1; if (f.n >= max) { f.until = Date.now() + 15 * 60 * 1000; f.n = 0; }
  loginFails.set(key, f);
}

// First-run bootstrap: default Super Admin "admin" / "admin" that MUST change its password at first login.
if (!DB.adminCount()) {
  const superRole = DB.listRoles().find((r) => r.is_system);
  const id = DB.createAdmin({ username: "admin", displayName: "Administrator", passwordHash: hashPassword("admin"), roleId: superRole.id, mustChange: true });
  DB.audit(id, "admin.seeded", { username: "admin" });
  console.log("[admin] created default admin account 'admin' — password must be changed at first login");
}

/* ========== Auth: LINE OAuth ========== */
// Where to land after signing in: the app (/app; a normal web browser is sent on to the landing page),
// or ?next=donate → the landing page's donate card. Fixed list only (no open redirect).
const AFTER_LOGIN = { donate: "/?donate=1" };
function setAfterLogin(req, res) {
  const next = String(req.query.next || "");
  if (AFTER_LOGIN[next]) res.cookie("goodoo_after_login", next, { httpOnly: true, sameSite: "lax", secure: PROD, maxAge: 600000, path: "/" });
  else res.clearCookie("goodoo_after_login", { path: "/" });
}
function afterLoginUrl(req, res) {
  const to = AFTER_LOGIN[req.cookies?.goodoo_after_login];
  res.clearCookie("goodoo_after_login", { path: "/" });
  return to || "/app";
}
app.get("/auth/line/login", (req, res) => {
  if (!lineConfigured) return res.status(500).send("LINE login not configured on server.");
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie("goodoo_oauth_state", state, { httpOnly: true, sameSite: "lax", secure: PROD, maxAge: 600000, path: "/" });
  setAfterLogin(req, res);
  const url = new URL("https://access.line.me/oauth2/v2.1/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", LINE_CHANNEL_ID);
  url.searchParams.set("redirect_uri", LINE_CALLBACK_URL);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", LINE_REQUEST_EMAIL ? "profile openid email" : "profile openid");
  res.redirect(url.toString());
});

// Readable error page for failed sign-ins (reason code shown, never secrets).
function loginErrorPage(res, status, reason) {
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  res.status(status).type("html").send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GooDoo — เข้าสู่ระบบไม่สำเร็จ</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#08080a;color:#f4f2f3;font-family:system-ui,sans-serif;padding:24px">
<div style="max-width:380px;text-align:center">
<img src="/icons/icon.svg" alt="" width="84" height="84">
<h2 style="margin:18px 0 8px">เข้าสู่ระบบด้วย LINE ไม่สำเร็จ</h2>
<p style="color:#a39ba1;margin:0 0 6px">กรุณาลองใหม่อีกครั้ง หากยังไม่ได้ให้แจ้งทีมงานพร้อมรหัสด้านล่าง</p>
<code style="display:inline-block;margin:6px 0 22px;color:#ff7a7a">${esc(reason)}</code><br>
<a href="/app" style="display:inline-block;padding:14px 22px;border-radius:12px;background:#06C755;color:#fff;text-decoration:none;font-weight:700">ลองอีกครั้ง</a>
</div></body>`);
}

app.get("/auth/line/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (req.query.error) {   // user cancelled on LINE, or LINE refused the request
      console.error(`[line] authorize error: ${req.query.error} ${req.query.error_description || ""}`);
      return loginErrorPage(res, 400, `authorize: ${req.query.error}`);
    }
    if (!code || !state || state !== req.cookies?.goodoo_oauth_state) {
      console.error("[line] state mismatch or missing code");
      return loginErrorPage(res, 400, "state_mismatch");
    }
    res.clearCookie("goodoo_oauth_state", { path: "/" });

    const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: LINE_CALLBACK_URL,
        client_id: LINE_CHANNEL_ID,
        client_secret: LINE_CHANNEL_SECRET,
      }),
    });
    if (!tokenRes.ok) {
      let detail = "";
      try { const e = await tokenRes.json(); detail = [e.error, e.error_description].filter(Boolean).join(": "); } catch (_) {}
      console.error(`[line] token exchange failed: HTTP ${tokenRes.status} ${detail}`);
      return loginErrorPage(res, 502, `token ${tokenRes.status} ${detail}`.trim());
    }
    const tok = await tokenRes.json();

    const profRes = await fetch("https://api.line.me/v2/profile", {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    });
    if (!profRes.ok) {
      console.error(`[line] profile fetch failed: HTTP ${profRes.status}`);
      return loginErrorPage(res, 502, `profile ${profRes.status}`);
    }
    const prof = await profRes.json();

    // Email lives in the ID token; verify it with LINE rather than trusting it blindly.
    let email = null;
    if (LINE_REQUEST_EMAIL && tok.id_token) {
      try {
        const v = await fetch("https://api.line.me/oauth2/v2.1/verify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ id_token: tok.id_token, client_id: LINE_CHANNEL_ID }),
        });
        if (v.ok) email = (await v.json()).email || null;
      } catch (_) { /* email is optional */ }
    }

    const user = DB.upsertUser({
      id: prof.userId,
      displayName: prof.displayName,
      pictureUrl: prof.pictureUrl,
      email,
      isAdmin: false,   // admin access is a separate username/password account (see /admin)
    });
    DB.logEvent(user.id, "login", { method: "line" });
    issueSession(res, user);
    res.redirect(afterLoginUrl(req, res));
  } catch (e) {
    console.error("[line] callback error:", e && e.message);
    loginErrorPage(res, 500, "callback_error");
  }
});

// Dev-only fake login for local testing (no LINE needed).
app.get("/auth/dev", (req, res) => {
  if (!DEV_LOGIN) return res.status(404).end();
  const id = String(req.query.id || "dev_user");
  const name = String(req.query.name || "Dev User");
  const user = DB.upsertUser({ id, displayName: name, pictureUrl: null, isAdmin: false });
  DB.logEvent(user.id, "login", { method: "dev" });
  issueSession(res, user);
  res.redirect(AFTER_LOGIN[req.query.next] || "/app");
});

/* ========== Auth: Sign in with Apple (iOS app) ========== */
// 1. The page asks for a one-time nonce (also kept in a short-lived cookie).
// 2. The iOS app shows Apple's sign-in sheet with that nonce and gives the page the identity token.
// 3. The page posts the token here; Apple's signature, our bundle ID and the nonce are checked.
app.post("/auth/apple/nonce", (req, res) => {
  const nonce = crypto.randomBytes(16).toString("hex");
  res.cookie("goodoo_apple_nonce", nonce, { httpOnly: true, sameSite: "lax", secure: PROD, maxAge: 600000, path: "/" });
  res.json({ nonce });
});
app.post("/auth/apple", async (req, res) => {
  const nonce = req.cookies?.goodoo_apple_nonce;
  res.clearCookie("goodoo_apple_nonce", { path: "/" });
  let who;
  try { who = await Apple.verifyIdentityToken(req.body?.identityToken, nonce); }
  catch (e) {
    console.warn("[apple] sign-in rejected:", e.message);
    return res.status(401).json({ error: "apple_rejected" });
  }
  const id = "apple_" + who.sub;
  const isNew = !DB.getUser(id);
  // Apple sends the name only the first time the user signs in to GooDoo.
  const name = String(req.body?.name || "").trim().slice(0, 80);
  const user = DB.upsertUser({
    id, displayName: name || (isNew ? "Apple" : null), pictureUrl: null,
    email: who.email, isAdmin: false,
  });
  try {
    const rt = await Apple.refreshTokenFor(req.body?.authorizationCode);
    if (rt) DB.setAppleRefreshToken(id, rt);
  } catch (e) { console.warn("[apple] token exchange:", e.message); }
  DB.logEvent(user.id, "login", { method: "apple" });
  issueSession(res, user);
  res.json({ ok: true });
});

app.post("/auth/logout", (req, res) => {
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ ok: true });
});

/* ========== App API (auth required) ========== */
app.get("/api/me", (req, res) => {
  const s = readSession(req);
  if (!s) return res.status(401).json({ error: "unauthorized" });
  const u = DB.getUser(s.sub);
  if (!u) return res.status(401).json({ error: "unauthorized" });
  res.json({ user: {
    id: u.id, name: u.display_name, picture: u.picture_url, isAdmin: !!u.is_admin,
    phone: u.phone_verified_at ? maskPhone(u.phone) : null,
    phoneVerified: !!u.phone_verified_at,
    requirePhone: phoneRequiredFor(u.id),
    donor: DB.isDonor(u.id),
  } });
});

// Store links for the landing page badges (empty = "coming soon").
app.get("/api/store-links", (req, res) => res.json(DB.getStoreLinks()));
// Donations: public, so the landing page can show the QR too. Only what the QR already encodes is exposed.
const DONATE_MIN = 20, DONATE_MAX = 50000, DONATE_PRESETS = [20, 50, 100, 300];
const stripeDonateOn = () => Stripe.stripeConfigured() && DB.getDonate().stripeOn;
app.get("/api/donate", (req, res) => {
  const d = DB.getDonate();
  const stripe = stripeDonateOn();
  res.json({
    enabled: !!(d.promptpay || d.link || stripe),
    qr: d.promptpay ? DB.promptPayPayload(d.promptpay) : null,
    name: d.name || null,
    link: d.link || null,
    stripe: stripe ? { min: DONATE_MIN, max: DONATE_MAX, presets: DONATE_PRESETS } : null,
    inApp: d.inAppOn,
  });
});
// Start a Stripe Checkout donation; signed-in users are linked so they get the supporter badge.
const checkoutHits = new Map();
app.post("/api/donate/checkout", async (req, res) => {
  if (!stripeDonateOn()) return res.status(404).json({ error: "stripe_off" });
  const ipKey = req.ip || "?"; const now = Date.now();
  const hits = (checkoutHits.get(ipKey) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (hits.length >= 10) return res.status(429).json({ error: "too_many" });
  hits.push(now); checkoutHits.set(ipKey, hits);
  const baht = Math.floor(Number(req.body?.amount));
  if (!Number.isFinite(baht) || baht < DONATE_MIN || baht > DONATE_MAX) return res.status(400).json({ error: "bad_amount", min: DONATE_MIN, max: DONATE_MAX });
  const s = readSession(req);
  // Back to the app or the landing page; both thank the donor on ?donated=1.
  const back = (PUBLIC_URL || `${req.protocol}://${req.get("host")}`) + (req.body?.from === "app" ? "/app" : "/");
  try {
    const cs = await Stripe.createDonationCheckout({
      baht, userId: s?.sub || null,
      successUrl: `${back}?donated=1`,
      cancelUrl: back,
    });
    DB.recordDonation({ sessionId: cs.id, userId: s?.sub || null, amount: baht * 100, currency: "thb", status: "pending", livemode: cs.livemode });
    res.json({ url: cs.url });
  } catch (e) {
    console.error("[stripe] checkout:", e.message);
    res.status(502).json({ error: "stripe_failed" });
  }
});

/* ========== Mobile number + SMS OTP ========== */
const OTP_TTL = 5 * 60 * 1000, OTP_COOLDOWN = 60 * 1000, OTP_MAX_ATTEMPTS = 5, OTP_MAX_SENDS_PER_HOUR = 5;

// Thai mobile -> E.164 (+66XXXXXXXXX). Accepts 08x-xxx-xxxx, 668x..., +668x...
function normalizeThaiPhone(input) {
  let d = String(input || "").replace(/[^\d+]/g, "");
  if (d.startsWith("+66")) d = "0" + d.slice(3);
  else if (d.startsWith("66") && d.length === 11) d = "0" + d.slice(2);
  if (!/^0[689]\d{8}$/.test(d)) return null;
  return "+66" + d.slice(1);
}
function maskPhone(e164) {
  if (!e164) return null;
  const local = "0" + e164.replace(/^\+66/, "");
  return local.slice(0, 3) + "-xxx-" + local.slice(-4);
}
const hashOtp = (userId, code) =>
  crypto.createHash("sha256").update(`${userId}:${code}:${JWT_SECRET}`).digest("hex");

app.post("/api/phone/request", requireAuth, async (req, res) => {
  const phone = normalizeThaiPhone(req.body?.phone);
  if (!phone) return res.status(400).json({ error: "invalid_phone" });
  const now = Date.now();
  const prev = DB.getOtp(req.userId);
  if (prev && now - prev.last_sent_at < OTP_COOLDOWN) {
    return res.status(429).json({ error: "cooldown", retryIn: Math.ceil((OTP_COOLDOWN - (now - prev.last_sent_at)) / 1000) });
  }
  let windowStart = now, sends = 1;
  if (prev && now - prev.window_start < 3600 * 1000) {
    if (prev.sends >= OTP_MAX_SENDS_PER_HOUR) return res.status(429).json({ error: "too_many", retryIn: 3600 });
    windowStart = prev.window_start; sends = prev.sends + 1;
  }
  let codeHash, refno = "", code = null;
  try {
    if (providerManagedOtp) {
      // ThaiBulkSMS generates + texts the code; we keep only its token.
      const r = await providerOtpRequest(phone);
      codeHash = "tbs:" + r.token; refno = r.refno;
    } else {
      code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
      await sendSms(phone, `รหัส OTP GooDoo ของคุณคือ ${code} (ใช้ได้ 5 นาที) ห้ามบอกรหัสนี้กับผู้อื่น`);
      codeHash = hashOtp(req.userId, code);
    }
  } catch (e) {
    console.error("SMS error:", e.message);
    return res.status(502).json({ error: "sms_failed" });
  }
  DB.saveOtp({ userId: req.userId, phone, codeHash, expiresAt: now + OTP_TTL, lastSentAt: now, windowStart, sends });
  DB.logEvent(req.userId, "otp_requested", null);
  const out = { ok: true, phone: maskPhone(phone), refno, cooldown: OTP_COOLDOWN / 1000 };
  if (DEV_LOGIN && smsProvider === "console") out.devCode = code; // local testing only
  res.json(out);
});

app.post("/api/phone/verify", requireAuth, async (req, res) => {
  const code = String(req.body?.code || "").replace(/\D/g, "");
  const otp = DB.getOtp(req.userId);
  if (!otp) return res.status(400).json({ error: "no_code" });
  if (Date.now() > otp.expires_at) { DB.deleteOtp(req.userId); return res.status(400).json({ error: "expired" }); }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) { DB.deleteOtp(req.userId); return res.status(429).json({ error: "too_many_attempts" }); }
  const wrong = () => {
    DB.bumpOtpAttempts(req.userId);
    return res.status(400).json({ error: "wrong_code", attemptsLeft: OTP_MAX_ATTEMPTS - otp.attempts - 1 });
  };
  if (otp.code_hash.startsWith("tbs:")) {
    if (code.length < 4 || code.length > 8) return wrong();
    let v;
    try { v = await providerOtpVerify(otp.code_hash.slice(4), code); }
    catch (e) { console.error("OTP verify error:", e.message); return res.status(502).json({ error: "sms_failed" }); }
    if (!v.ok) {
      console.error("OTP verify rejected:", v.detail);
      if (v.expired) { DB.deleteOtp(req.userId); return res.status(400).json({ error: "expired" }); }
      return wrong();
    }
  } else {
    const a = Buffer.from(hashOtp(req.userId, code)), b = Buffer.from(otp.code_hash);
    if (code.length !== 6 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return wrong();
  }
  DB.setPhoneVerified(req.userId, otp.phone);
  DB.deleteOtp(req.userId);
  DB.logEvent(req.userId, "phone_verified", null);
  res.json({ ok: true, phone: maskPhone(otp.phone) });
});

// The user deletes their own account and all data stored about them, then is signed out.
app.post("/api/account/delete", requireAuth, async (req, res) => {
  // Sign in with Apple: tell Apple too, so GooDoo leaves the user's Apple ID (App Store rule).
  const rt = DB.getUser(req.userId)?.apple_refresh_token;
  if (rt) { try { await Apple.revoke(rt); } catch (e) { console.warn("[apple] revoke:", e.message); } }
  DB.deleteUserData(req.userId);
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ ok: true });
});

app.post("/api/event", requireAuth, (req, res) => {
  const { type, meta } = req.body || {};
  if (!type) return res.status(400).json({ error: "type required" });
  DB.logEvent(req.userId, type, meta);
  res.json({ ok: true });
});

app.get("/api/announcements", requireAuth, (req, res) => {
  res.json({ items: DB.announcementsForUser(req.userId) });
});
app.post("/api/announcements/:id/read", requireAuth, (req, res) => {
  DB.markAnnouncementRead(Number(req.params.id), req.userId);
  res.json({ ok: true });
});

/* ========== Admin auth ========== */
app.get("/api/admin/auth/state", (req, res) => {
  const a = currentAdmin(req);
  res.json({ me: a ? publicAdmin(a) : null });
});

app.post("/api/admin/auth/login", (req, res) => {
  const { username, password } = req.body || {};
  const ipKey = "ip:" + req.ip, userKey = `u:${String(username || "").toLowerCase()}|${req.ip}`;
  if (loginLocked(ipKey) || loginLocked(userKey)) return res.status(429).json({ error: "locked" });
  const admin = typeof username === "string" ? DB.getAdminByUsername(username) : null;
  if (!admin || !admin.active || !verifyPassword(password, admin.password_hash)) {
    loginFailed(userKey, 5); loginFailed(ipKey, 20);
    if (admin) DB.audit(admin.id, "admin.login_failed", { ip: req.ip });
    return res.status(401).json({ error: "bad_credentials" });
  }
  loginFails.delete(userKey);
  DB.touchAdminLogin(admin.id);
  DB.audit(admin.id, "admin.login", { ip: req.ip });
  issueAdminSession(res, admin);
  res.json({ ok: true });
});

app.post("/api/admin/auth/logout", (req, res) => {
  res.clearCookie(ADMIN_COOKIE, { path: "/" });
  res.json({ ok: true });
});

app.post("/api/admin/auth/password", requirePerm(null), (req, res) => {
  const { current, next: nextPw } = req.body || {};
  if (!verifyPassword(current, req.admin.password_hash)) return res.status(403).json({ error: "bad_credentials" });
  if (!pwOk(nextPw)) return res.status(400).json({ error: "weak_password" });
  if (nextPw === current) return res.status(400).json({ error: "same_password" });
  DB.setAdminPassword(req.admin.id, hashPassword(nextPw), false);
  DB.audit(req.admin.id, "admin.password_changed", null);
  issueAdminSession(res, DB.getAdmin(req.admin.id));
  res.json({ ok: true });
});

/* ========== Admin API (permission-checked) ========== */
app.get("/api/admin/overview", requirePerm("dashboard.view"), (req, res) => res.json(DB.overview()));
app.get("/api/admin/users", requirePerm("users.view"), (req, res) => res.json({ users: DB.listUsersWithStats() }));
app.get("/api/admin/users/:id", requirePerm("users.view"), (req, res) => {
  const d = DB.userDetail(req.params.id);
  if (!d) return res.status(404).json({ error: "not found" });
  res.json(d);
});
app.get("/api/admin/store-links", requirePerm("settings.manage"), (req, res) => res.json({ links: DB.getStoreLinks() }));
app.post("/api/admin/store-links", requirePerm("settings.manage"), (req, res) => {
  const r = DB.setStoreLinks(req.body || {});
  if (r.error) return res.status(400).json({ error: r.error });
  DB.audit(req.admin.id, "store_links.update", r.links);
  res.json(r);
});
app.get("/api/admin/donate", requirePerm("settings.manage"), (req, res) =>
  res.json({ donate: DB.getDonate(), stripe: { configured: Stripe.stripeConfigured(), testMode: Stripe.stripeTestMode() } }));
app.post("/api/admin/donate", requirePerm("settings.manage"), (req, res) => {
  const r = DB.setDonate(req.body || {});
  if (r.error) return res.status(400).json({ error: r.error });
  DB.audit(req.admin.id, "donate.update", { name: r.donate.name, link: !!r.donate.link, promptpay: !!r.donate.promptpay, stripe: r.donate.stripeOn, inApp: r.donate.inAppOn });
  res.json(r);
});
// Who donated (Stripe). Visible to whoever can see users.
app.get("/api/admin/donations", requirePerm("users.view"), (req, res) =>
  res.json({ items: DB.listDonations(), summary: DB.donationSummary(), stripe: { configured: Stripe.stripeConfigured(), testMode: Stripe.stripeTestMode() } }));
app.get("/api/admin/announcements", requirePerm("announcements.manage"), (req, res) =>
  res.json({ items: DB.listAnnouncements({ activeOnly: false }), totalUsers: DB.overview().totalUsers }));
app.post("/api/admin/announcements", requirePerm("announcements.manage"), (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: "title and body required" });
  const item = DB.createAnnouncement({ title, body, createdBy: "admin:" + req.admin.username });
  DB.audit(req.admin.id, "announcement.create", { id: item.id, title });
  // Optionally also post it to the Facebook Page right away.
  let fb = null;
  if (req.body?.postToFacebook && FB.fbConfigured() && req.admin.perms.includes("social.manage")) {
    fb = DB.createFbPost({ message: `${title}\n\n${body}`, link: "https://goodoo.tv", source: "announcement:" + item.id, createdBy: "admin:" + req.admin.username });
    runFbQueue();
  }
  res.json({ item, fb });
});
app.post("/api/admin/announcements/:id/active", requirePerm("announcements.manage"), (req, res) => {
  DB.setAnnouncementActive(Number(req.params.id), !!req.body?.active);
  DB.audit(req.admin.id, req.body?.active ? "announcement.show" : "announcement.hide", { id: Number(req.params.id) });
  res.json({ ok: true });
});
app.delete("/api/admin/announcements/:id", requirePerm("announcements.manage"), (req, res) => {
  DB.deleteAnnouncement(Number(req.params.id));
  DB.audit(req.admin.id, "announcement.delete", { id: Number(req.params.id) });
  res.json({ ok: true });
});

/* ---------- Admin accounts ---------- */
app.get("/api/admin/permissions", requirePerm("admins.manage"), (req, res) => res.json({ permissions: DB.PERMISSIONS }));
app.get("/api/admin/admins", requirePerm("admins.manage"), (req, res) => res.json({ admins: DB.listAdmins() }));

app.post("/api/admin/admins", requirePerm("admins.manage"), (req, res) => {
  const { username, displayName, password, roleId } = req.body || {};
  if (!usernameOk(username)) return res.status(400).json({ error: "bad_username" });
  if (!pwOk(password)) return res.status(400).json({ error: "weak_password" });
  if (!DB.getRole(Number(roleId))) return res.status(400).json({ error: "bad_role" });
  if (DB.getAdminByUsername(username)) return res.status(409).json({ error: "username_taken" });
  const id = DB.createAdmin({ username, displayName, passwordHash: hashPassword(password), roleId: Number(roleId) });
  DB.audit(req.admin.id, "admin.create", { id, username, roleId: Number(roleId) });
  res.json({ ok: true, id });
});

app.patch("/api/admin/admins/:id", requirePerm("admins.manage"), (req, res) => {
  const id = Number(req.params.id);
  const target = DB.getAdmin(id);
  if (!target) return res.status(404).json({ error: "not found" });
  const { displayName, roleId, active } = req.body || {};
  if (roleId != null && !DB.getRole(Number(roleId))) return res.status(400).json({ error: "bad_role" });
  if (id === req.admin.id && (active === false || (roleId != null && Number(roleId) !== target.role_id)))
    return res.status(400).json({ error: "cannot_change_self" });
  const before = { roleId: target.role_id, active: target.active };
  DB.updateAdmin(id, { displayName, roleId: roleId != null ? Number(roleId) : null, active });
  if (!DB.activeManagerCount()) {               // would lock everyone out of admin management
    DB.updateAdmin(id, { roleId: before.roleId, active: !!before.active });
    return res.status(400).json({ error: "last_manager" });
  }
  DB.audit(req.admin.id, "admin.update", { id, username: target.username, displayName, roleId, active });
  res.json({ ok: true });
});

app.post("/api/admin/admins/:id/password", requirePerm("admins.manage"), (req, res) => {
  const id = Number(req.params.id);
  const target = DB.getAdmin(id);
  if (!target) return res.status(404).json({ error: "not found" });
  if (!pwOk(req.body?.password)) return res.status(400).json({ error: "weak_password" });
  DB.setAdminPassword(id, hashPassword(req.body.password), id !== req.admin.id);   // owner must replace it
  DB.audit(req.admin.id, "admin.password_reset", { id, username: target.username });
  res.json({ ok: true });
});

app.delete("/api/admin/admins/:id", requirePerm("admins.manage"), (req, res) => {
  const id = Number(req.params.id);
  const target = DB.getAdmin(id);
  if (!target) return res.status(404).json({ error: "not found" });
  if (id === req.admin.id) return res.status(400).json({ error: "cannot_change_self" });
  const others = DB.listAdmins().filter((a) => a.id !== id && a.active && DB.rolePerms(a.role_id).includes("admins.manage"));
  if (!others.length) return res.status(400).json({ error: "last_manager" });
  DB.deleteAdmin(id);
  DB.audit(req.admin.id, "admin.delete", { id, username: target.username });
  res.json({ ok: true });
});

/* ---------- Roles ---------- */
app.get("/api/admin/roles", requirePerm("admins.manage"), (req, res) => res.json({ roles: DB.listRoles() }));

app.post("/api/admin/roles", requirePerm("admins.manage"), (req, res) => {
  const { name, description, permissions } = req.body || {};
  if (!name || String(name).trim().length < 2) return res.status(400).json({ error: "bad_name" });
  try {
    const id = DB.createRole({ name: String(name).trim().slice(0, 60), description: description ? String(description).slice(0, 200) : null, permissions: Array.isArray(permissions) ? permissions : [] });
    DB.audit(req.admin.id, "role.create", { id, name, permissions });
    res.json({ ok: true, id });
  } catch (_) { res.status(409).json({ error: "name_taken" }); }
});

app.patch("/api/admin/roles/:id", requirePerm("admins.manage"), (req, res) => {
  const id = Number(req.params.id);
  const role = DB.getRole(id);
  if (!role) return res.status(404).json({ error: "not found" });
  if (role.is_system) return res.status(400).json({ error: "system_role" });
  const { name, description, permissions } = req.body || {};
  const before = DB.rolePerms(id);
  try {
    DB.updateRole(id, { name: name ? String(name).trim().slice(0, 60) : null, description: description != null ? String(description).slice(0, 200) : null, permissions: Array.isArray(permissions) ? permissions : null });
  } catch (_) { return res.status(409).json({ error: "name_taken" }); }
  if (!DB.activeManagerCount()) { DB.updateRole(id, { permissions: before }); return res.status(400).json({ error: "last_manager" }); }
  DB.audit(req.admin.id, "role.update", { id, name, permissions });
  res.json({ ok: true });
});

app.delete("/api/admin/roles/:id", requirePerm("admins.manage"), (req, res) => {
  const id = Number(req.params.id);
  const role = DB.listRoles().find((r) => r.id === id);
  if (!role) return res.status(404).json({ error: "not found" });
  if (role.is_system) return res.status(400).json({ error: "system_role" });
  if (role.admin_count) return res.status(400).json({ error: "role_in_use" });
  DB.deleteRole(id);
  DB.audit(req.admin.id, "role.delete", { id, name: role.name });
  res.json({ ok: true });
});

app.get("/api/admin/audit", requirePerm("audit.view"), (req, res) => res.json({ items: DB.listAudit(300) }));

/* ========== Config for the frontend ========== */
app.get("/api/config", (req, res) => {
  res.json({ auth: true, lineConfigured, devLogin: !!DEV_LOGIN, requirePhone, apple: true });
});

/* ========== Static (the PWA) ========== */
app.get("/healthz", (req, res) => res.json({ ok: true }));
// never expose server source / build dirs
app.use((req, res, next) => {
  if (/^\/(server|androidauto|\.git)(\/|$)/.test(req.path)) return res.status(404).end();
  next();
});
// The admin is one page with its own routes (/admin/<page>, /admin/users/<id>).
app.get(["/admin", /^\/admin\/[\w%.-]+(\/[^/]+)?\/?$/], (req, res) => res.sendFile(path.join(__dirname, "..", "public", "admin.html")));

// "/"   -> the landing page (download + donate), signed in or not
// "/app" -> the app (LINE login gate when signed out); index.html sends normal web browsers back to "/"
const APP_HTML = path.join(ROOT, "index.html");
const LANDING_HTML = path.join(ROOT, "promo", "index.html");
// Public pages the Google Play listing links to.
app.get("/privacy", (req, res) => res.sendFile(path.join(ROOT, "promo", "privacy.html")));
app.get("/delete-account", (req, res) => res.sendFile(path.join(ROOT, "promo", "delete-account.html")));
app.get("/", (req, res) => {
  res.set("Cache-Control", "no-store");
  // Always the landing page: the app itself is used inside the Android/iOS apps (/app).
  // The landing lives in /promo/; a <base> keeps its relative links working at "/".
  const html = fs.readFileSync(LANDING_HTML, "utf8").replace("<head>", '<head>\n  <base href="/promo/">');
  res.type("html").send(html);
});
app.get("/app", (req, res) => {
  // Express matches "/app/" here too; the app's relative asset paths need "/app" (no slash).
  if (req.path.endsWith("/")) {
    const q = req.originalUrl.indexOf("?");
    return res.redirect(301, "/app" + (q >= 0 ? req.originalUrl.slice(q) : ""));
  }
  res.set("Cache-Control", "no-store");
  res.sendFile(APP_HTML);
});
app.use(express.static(ROOT, { index: false, dotfiles: "ignore" }));

/* ========== Facebook Page auto-posting ========== */
// Images uploaded for posts live next to the database (kept across releases) and are served at
// /media/<file> so Facebook can fetch them by URL.
const MEDIA_DIR = path.join(path.dirname(process.env.DB_PATH || "./data/goodoo.db"), "media");
try { fs.mkdirSync(MEDIA_DIR, { recursive: true }); } catch (_) {}
app.use("/media", express.static(MEDIA_DIR, { maxAge: "30d", index: false, dotfiles: "deny" }));
const MEDIA_EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "video/mp4": ".mp4", "video/quicktime": ".mov" };
const mediaTypeOf = (url) => /\.(mp4|mov)$/i.test(url || "") ? "video" : "image";
// Absolute site URL for media links Facebook downloads. APP_BASE_URL may be a path, so only use it
// when it is a full URL; in production fall back to https://goodoo.tv (IIS may hide the real host).
const PUBLIC_URL = process.env.PUBLIC_URL
  || (/^https?:\/\//i.test(APP_BASE_URL) ? APP_BASE_URL : (PROD ? "https://goodoo.tv" : ""));
const publicBase = (req) => (PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");

app.get("/api/admin/fb/status", requirePerm("social.manage"), async (req, res) => {
  if (!FB.fbConfigured()) return res.json({ configured: false });
  try { const p = await FB.pageInfo(); res.json({ configured: true, ok: true, page: { name: p.name, link: p.link } }); }
  catch (e) { res.json({ configured: true, ok: false, error: e.message }); }
});
app.get("/api/admin/fb/posts", requirePerm("social.manage"), (req, res) =>
  res.json({ items: DB.listFbPosts(100).map((p) => ({ ...p, url: FB.postUrl(p.fb_post_id) })) }));
// Raw image/video body (Content-Type image/* or video/mp4|quicktime); returns its public URL.
function saveMedia(req, res) {
  const ext = MEDIA_EXT[(req.get("content-type") || "").split(";")[0].trim()];
  if (!ext || !Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: "bad_media" });
  const name = crypto.randomBytes(12).toString("hex") + ext;
  fs.writeFileSync(path.join(MEDIA_DIR, name), req.body);
  res.json({ url: `${publicBase(req)}/media/${name}`, mediaType: mediaTypeOf(name) });
}
const rawMedia = express.raw({ type: ["image/*", "video/mp4", "video/quicktime"], limit: "200mb" });
app.post("/api/admin/fb/media", requirePerm("social.manage"), rawMedia, saveMedia);
app.post("/api/admin/fb/posts", requirePerm("social.manage"), (req, res) => {
  const message = String(req.body?.message || "").trim().slice(0, 5000);
  const link = String(req.body?.link || "").trim();
  const imageUrl = String(req.body?.imageUrl || "").trim();
  if (!message && !imageUrl) return res.status(400).json({ error: "empty_post" });
  if (link && !/^https?:\/\/\S+$/i.test(link)) return res.status(400).json({ error: "invalid_link" });
  if (imageUrl && !/^https:\/\/\S+$/i.test(imageUrl)) return res.status(400).json({ error: "invalid_link" });
  // scheduledAt: ISO time from the browser; empty = now. Stored as UTC 'YYYY-MM-DD HH:MM:SS'.
  let at = null;
  if (req.body?.scheduledAt) {
    const d = new Date(req.body.scheduledAt);
    if (isNaN(d)) return res.status(400).json({ error: "invalid_time" });
    at = d.toISOString().replace("T", " ").slice(0, 19);
  }
  const mediaType = mediaTypeOf(imageUrl) === "video" && req.body?.asReel ? "reel" : mediaTypeOf(imageUrl);
  const post = DB.createFbPost({ message, link, imageUrl, mediaType, scheduledAt: at, source: "manual", createdBy: "admin:" + req.admin.username });
  DB.audit(req.admin.id, "fb.post.create", { id: post.id, at: post.scheduled_at });
  if (!at) runFbQueue();
  res.json({ item: post });
});
// Approve a pending post (e.g. made by Kitti): posts right away unless a later time is given.
app.post("/api/admin/fb/posts/:id/approve", requirePerm("social.manage"), (req, res) => {
  let at = null;
  if (req.body?.scheduledAt) {
    const d = new Date(req.body.scheduledAt);
    if (isNaN(d)) return res.status(400).json({ error: "invalid_time" });
    at = d.toISOString().replace("T", " ").slice(0, 19);
  }
  const message = typeof req.body?.message === "string" ? req.body.message.trim().slice(0, 5000) : undefined;
  const item = DB.approveFbPost(Number(req.params.id), { message, scheduledAt: at, approvedBy: "admin:" + req.admin.username });
  if (!item) return res.status(409).json({ error: "not_pending" });
  DB.audit(req.admin.id, "fb.post.approve", { id: item.id, at: item.scheduled_at });
  runFbQueue();
  res.json({ item });
});
app.post("/api/admin/fb/posts/:id/reject", requirePerm("social.manage"), (req, res) => {
  const ok = DB.setFbPostStatus(Number(req.params.id), "rejected", ["pending"]);
  if (ok) DB.audit(req.admin.id, "fb.post.reject", { id: Number(req.params.id) });
  res.json({ ok });
});
app.post("/api/admin/fb/posts/:id/cancel", requirePerm("social.manage"), (req, res) => {
  const ok = DB.setFbPostStatus(Number(req.params.id), "cancelled", ["queued"]);
  if (ok) DB.audit(req.admin.id, "fb.post.cancel", { id: Number(req.params.id) });
  res.json({ ok });
});
app.post("/api/admin/fb/posts/:id/retry", requirePerm("social.manage"), (req, res) => {
  const ok = DB.setFbPostStatus(Number(req.params.id), "queued", ["failed", "cancelled"]);
  if (ok) { DB.audit(req.admin.id, "fb.post.retry", { id: Number(req.params.id) }); runFbQueue(); }
  res.json({ ok });
});
app.delete("/api/admin/fb/posts/:id", requirePerm("social.manage"), (req, res) => {
  const ok = DB.deleteFbPost(Number(req.params.id));
  if (ok) DB.audit(req.admin.id, "fb.post.delete", { id: Number(req.params.id) });
  res.json({ ok });
});

// Automation (Kitti via Claude on the team PC): may only create PENDING posts and upload media.
// Bearer token = GOODOO_AUTOMATION_TOKEN (set by deploy\set-facebook.ps1). Nothing goes out
// until an admin approves it in admin → โพสต์ Facebook.
function requireAutomation(req, res, next) {
  const want = process.env.GOODOO_AUTOMATION_TOKEN || "";
  const got = (req.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = want.length >= 32 && got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
  if (!ok) return res.status(401).json({ error: "unauthorized" });
  next();
}
app.post("/api/automation/fb/media", requireAutomation, rawMedia, saveMedia);
app.post("/api/automation/fb/posts", requireAutomation, (req, res) => {
  const message = String(req.body?.message || "").trim().slice(0, 5000);
  const imageUrl = String(req.body?.mediaUrl || req.body?.imageUrl || "").trim();
  const link = String(req.body?.link || "").trim();
  if (!message && !imageUrl) return res.status(400).json({ error: "empty_post" });
  if (imageUrl && !/^https?:\/\/\S+$/i.test(imageUrl)) return res.status(400).json({ error: "invalid_link" });
  if (link && !/^https?:\/\/\S+$/i.test(link)) return res.status(400).json({ error: "invalid_link" });
  const source = /^[a-z0-9_-]{1,30}$/i.test(req.body?.source || "") ? req.body.source : "automation";
  // asReel: a vertical video goes out as a Facebook Reel instead of a regular video post.
  const mediaType = mediaTypeOf(imageUrl) === "video" && req.body?.asReel ? "reel" : mediaTypeOf(imageUrl);
  const item = DB.createFbPost({ message, link, imageUrl, mediaType, source, createdBy: source, pending: true });
  res.json({ item });
});

// Scheduler: every minute, publish queued posts whose time has come.
let fbBusy = false;
async function runFbQueue() {
  if (fbBusy || !FB.fbConfigured()) return;
  fbBusy = true;
  try {
    for (const p of DB.takeDueFbPosts()) {
      try {
        const fbPostId = await FB.publish({ message: p.message, link: p.link, imageUrl: p.image_url, mediaType: p.media_type });
        DB.finishFbPost(p.id, { ok: true, fbPostId });
      } catch (e) {
        DB.finishFbPost(p.id, { ok: false, error: e.message });
        console.warn(`fb post ${p.id} failed: ${e.message}`);
      }
    }
  } finally { fbBusy = false; }
}
setInterval(runFbQueue, 60 * 1000);

app.listen(PORT, () => {
  console.log(`GooDoo server on :${PORT}  (LINE ${lineConfigured ? "configured" : "NOT configured"}${DEV_LOGIN ? ", DEV_LOGIN on" : ""})`);
});
