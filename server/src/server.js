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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..", ".."); // repo root (the PWA)

const {
  PORT = 8080,
  JWT_SECRET = "dev-insecure-secret-change-me",
  LINE_CHANNEL_ID,
  LINE_CHANNEL_SECRET,
  LINE_CALLBACK_URL,
  APP_BASE_URL = "",
  ADMIN_LINE_IDS = "",
  DEV_LOGIN = "",
  LINE_REQUEST_EMAIL = "",   // set to 1 only after LINE approves "Email address permission"
  REQUIRE_PHONE = "1",       // 1 = users must verify a mobile number (SMS OTP) before using the app
  NODE_ENV = "development",
} = process.env;
const requirePhone = REQUIRE_PHONE !== "0";

const PROD = NODE_ENV === "production";
const ADMIN_IDS = ADMIN_LINE_IDS.split(",").map((s) => s.trim()).filter(Boolean);
const COOKIE = "goodoo_session";
const lineConfigured = !!(LINE_CHANNEL_ID && LINE_CHANNEL_SECRET && LINE_CALLBACK_URL);

const app = express();
app.set("trust proxy", 1);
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
function requireAdmin(req, res, next) {
  const s = readSession(req);
  if (!s) return res.status(401).json({ error: "unauthorized" });
  const u = DB.getUser(s.sub);
  if (!u || !u.is_admin) return res.status(403).json({ error: "forbidden" });
  req.userId = s.sub;
  next();
}
const isAdminId = (id) => ADMIN_IDS.includes(id);

/* ========== Auth: LINE OAuth ========== */
app.get("/auth/line/login", (req, res) => {
  if (!lineConfigured) return res.status(500).send("LINE login not configured on server.");
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie("goodoo_oauth_state", state, { httpOnly: true, sameSite: "lax", secure: PROD, maxAge: 600000, path: "/" });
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
      isAdmin: isAdminId(prof.userId),
    });
    DB.logEvent(user.id, "login", { method: "line" });
    issueSession(res, user);
    res.redirect(APP_BASE_URL || "/");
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
  const admin = req.query.admin === "1" || isAdminId(id);
  const user = DB.upsertUser({ id, displayName: name, pictureUrl: null, isAdmin: admin });
  DB.logEvent(user.id, "login", { method: "dev" });
  issueSession(res, user);
  res.redirect("/");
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
    requirePhone,
  } });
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

/* ========== Admin API ========== */
app.get("/api/admin/overview", requireAdmin, (req, res) => res.json(DB.overview()));
app.get("/api/admin/users", requireAdmin, (req, res) => res.json({ users: DB.listUsersWithStats() }));
app.get("/api/admin/users/:id", requireAdmin, (req, res) => {
  const d = DB.userDetail(req.params.id);
  if (!d) return res.status(404).json({ error: "not found" });
  res.json(d);
});
app.get("/api/admin/announcements", requireAdmin, (req, res) =>
  res.json({ items: DB.listAnnouncements({ activeOnly: false }) }));
app.post("/api/admin/announcements", requireAdmin, (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: "title and body required" });
  res.json({ item: DB.createAnnouncement({ title, body, createdBy: req.userId }) });
});
app.post("/api/admin/announcements/:id/active", requireAdmin, (req, res) => {
  DB.setAnnouncementActive(Number(req.params.id), !!req.body?.active);
  res.json({ ok: true });
});
app.delete("/api/admin/announcements/:id", requireAdmin, (req, res) => {
  DB.deleteAnnouncement(Number(req.params.id));
  res.json({ ok: true });
});

/* ========== Config for the frontend ========== */
app.get("/api/config", (req, res) => {
  res.json({ auth: true, lineConfigured, devLogin: !!DEV_LOGIN, requirePhone });
});

/* ========== Static (the PWA) ========== */
app.get("/healthz", (req, res) => res.json({ ok: true }));
// never expose server source / build dirs
app.use((req, res, next) => {
  if (/^\/(server|androidauto|\.git)(\/|$)/.test(req.path)) return res.status(404).end();
  next();
});
app.get("/admin", (req, res) => res.sendFile(path.join(__dirname, "..", "public", "admin.html")));

// "/"   -> the app for signed-in users, otherwise the landing page
// "/app" -> always the app (shows the LINE login gate when signed out)
const APP_HTML = path.join(ROOT, "index.html");
const LANDING_HTML = path.join(ROOT, "promo", "index.html");
app.get("/", (req, res) => {
  res.set("Cache-Control", "no-store");
  const s = readSession(req);
  if (s && DB.getUser(s.sub)) return res.sendFile(APP_HTML);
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

app.listen(PORT, () => {
  console.log(`GooDoo server on :${PORT}  (LINE ${lineConfigured ? "configured" : "NOT configured"}${DEV_LOGIN ? ", DEV_LOGIN on" : ""})`);
});
