// GooDoo DB layer — uses Node's built-in node:sqlite (no native deps).
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const DB_PATH = process.env.DB_PATH || "./data/goodoo.db";
try { mkdirSync(dirname(DB_PATH), { recursive: true }); } catch (_) {}

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,          -- LINE userId
    display_name  TEXT,
    picture_url   TEXT,
    is_admin      INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL,
    type       TEXT NOT NULL,
    meta       TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
  CREATE INDEX IF NOT EXISTS idx_events_time ON events(created_at);

  CREATE TABLE IF NOT EXISTS announcements (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    created_by TEXT,
    active     INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS announcement_reads (
    announcement_id INTEGER NOT NULL,
    user_id         TEXT NOT NULL,
    read_at         TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (announcement_id, user_id)
  );
`);

// Migrations for columns added after first release (SQLite has no ADD COLUMN IF NOT EXISTS).
try { db.exec(`ALTER TABLE users ADD COLUMN email TEXT`); } catch (_) { /* already exists */ }
try { db.exec(`ALTER TABLE users ADD COLUMN phone TEXT`); } catch (_) {}
try { db.exec(`ALTER TABLE users ADD COLUMN phone_verified_at TEXT`); } catch (_) {}
// Sign in with Apple: refresh token, kept only to revoke it when the user deletes the account.
try { db.exec(`ALTER TABLE users ADD COLUMN apple_refresh_token TEXT`); } catch (_) {}
// Key/value settings edited in admin (e.g. the donation PromptPay ID).
db.exec(`
  CREATE TABLE IF NOT EXISTS app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Facebook Page posts queued from the admin (posted by the scheduler in server.js).
db.exec(`
  CREATE TABLE IF NOT EXISTS fb_posts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    message      TEXT NOT NULL DEFAULT '',
    link         TEXT,
    image_url    TEXT,                                -- public URL of the image or video
    media_type   TEXT,                                -- image | video | NULL (text/link post)
    scheduled_at TEXT NOT NULL,                       -- UTC 'YYYY-MM-DD HH:MM:SS'
    status       TEXT NOT NULL DEFAULT 'queued',      -- pending | queued | posting | posted | failed | cancelled | rejected
    fb_post_id   TEXT,
    error        TEXT,
    source       TEXT,                                -- manual | announcement:<id> | kitti | automation
    created_by   TEXT,
    approved_by  TEXT,
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    posted_at    TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_fb_posts_due ON fb_posts(status, scheduled_at);
`);
/** pending = waits for an admin to approve (posts made by Kitti / automation always start here). */
export function createFbPost({ message, link, imageUrl, mediaType, scheduledAt, source, createdBy, pending = false }) {
  const at = scheduledAt || db.prepare(`SELECT datetime('now') t`).get().t;
  const id = db.prepare(`INSERT INTO fb_posts (message, link, image_url, media_type, scheduled_at, status, source, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(message || "", link || null, imageUrl || null, imageUrl ? (mediaType || "image") : null, at,
      pending ? "pending" : "queued", source || "manual", createdBy || null).lastInsertRowid;
  return getFbPost(id);
}
export const getFbPost = (id) => db.prepare(`SELECT * FROM fb_posts WHERE id = ?`).get(id) || null;
export function listFbPosts(limit = 100) {
  return db.prepare(`
    SELECT * FROM fb_posts
    ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'queued' THEN 1 WHEN 'posting' THEN 1 ELSE 2 END,
             CASE WHEN status IN ('pending','queued') THEN scheduled_at END ASC,
             scheduled_at DESC, id DESC
    LIMIT ?`).all(limit);
}
/** Approve a pending post: it joins the queue (optionally with new text / time). */
export function approveFbPost(id, { message, scheduledAt, approvedBy }) {
  const p = getFbPost(id);
  if (!p || p.status !== "pending") return null;
  db.prepare(`UPDATE fb_posts SET status = 'queued', message = ?, scheduled_at = ?, approved_by = ? WHERE id = ?`)
    .run(message ?? p.message, scheduledAt || db.prepare(`SELECT datetime('now') t`).get().t, approvedBy || null, id);
  return getFbPost(id);
}
/** Queued posts whose time has come; marks them 'posting' so a second tick won't pick them up. */
export function takeDueFbPosts() {
  const due = db.prepare(`SELECT * FROM fb_posts WHERE status = 'queued' AND scheduled_at <= datetime('now') ORDER BY scheduled_at LIMIT 5`).all();
  for (const p of due) db.prepare(`UPDATE fb_posts SET status = 'posting' WHERE id = ?`).run(p.id);
  return due;
}
export function finishFbPost(id, { ok, fbPostId, error }) {
  db.prepare(`UPDATE fb_posts SET status = ?, fb_post_id = ?, error = ?, posted_at = CASE WHEN ? THEN datetime('now') ELSE posted_at END WHERE id = ?`)
    .run(ok ? "posted" : "failed", fbPostId || null, error ? String(error).slice(0, 500) : null, ok ? 1 : 0, id);
}
export function setFbPostStatus(id, status, onlyFrom) {
  const r = db.prepare(`UPDATE fb_posts SET status = ?, error = CASE WHEN ? = 'queued' THEN NULL ELSE error END WHERE id = ? AND status IN (${onlyFrom.map(() => "?").join(",")})`)
    .run(status, status, id, ...onlyFrom);
  return r.changes > 0;
}
export function deleteFbPost(id) {
  return db.prepare(`DELETE FROM fb_posts WHERE id = ? AND status IN ('pending','queued','failed','cancelled','rejected')`).run(id).changes > 0;
}

export function getSetting(key, fallback = null) {
  const r = db.prepare(`SELECT value FROM app_settings WHERE key = ?`).get(key);
  return r ? r.value : fallback;
}
export function setSetting(key, value) {
  db.prepare(`INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run(key, String(value));
}
db.exec(`
  CREATE TABLE IF NOT EXISTS otp_codes (
    user_id      TEXT PRIMARY KEY,
    phone        TEXT NOT NULL,
    code_hash    TEXT NOT NULL,
    expires_at   INTEGER NOT NULL,      -- epoch ms
    attempts     INTEGER NOT NULL DEFAULT 0,
    last_sent_at INTEGER NOT NULL,      -- epoch ms
    window_start INTEGER NOT NULL,      -- epoch ms, start of the hourly send window
    sends        INTEGER NOT NULL DEFAULT 0
  );
`);

/* ---------- Admin accounts + RBAC (separate from LINE end-users) ---------- */
db.exec(`
  CREATE TABLE IF NOT EXISTS roles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE COLLATE NOCASE,
    description TEXT,
    is_system   INTEGER NOT NULL DEFAULT 0,     -- system roles can't be deleted / have fixed perms
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS role_permissions (
    role_id    INTEGER NOT NULL,
    permission TEXT NOT NULL,
    PRIMARY KEY (role_id, permission)
  );
  CREATE TABLE IF NOT EXISTS admin_users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name  TEXT,
    password_hash TEXT NOT NULL,
    role_id       INTEGER NOT NULL,
    active        INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    last_login_at TEXT
  );
  CREATE TABLE IF NOT EXISTS admin_audit (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id   INTEGER,
    action     TEXT NOT NULL,
    detail     TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_audit_time ON admin_audit(created_at);
`);

try { db.exec(`ALTER TABLE admin_users ADD COLUMN must_change_pw INTEGER NOT NULL DEFAULT 0`); } catch (_) {}

export const PERMISSIONS = {
  "dashboard.view": "ดูภาพรวม",
  "users.view": "ดูผู้ใช้และการใช้งานรายคน",
  "announcements.manage": "ส่ง/แก้ไขประกาศถึงผู้ใช้",
  "settings.manage": "ตั้งค่าระบบ (Donate, ลิงก์ดาวน์โหลดแอป)",
  "social.manage": "โพสต์ลงเพจ Facebook (ตั้งเวลา/โพสต์ทันที)",
  "admins.manage": "จัดการผู้ดูแลและบทบาท",
  "audit.view": "ดูบันทึกการทำงานของผู้ดูแล",
};
const ALL_PERMS = Object.keys(PERMISSIONS);

// Seed default roles once.
if (!db.prepare(`SELECT COUNT(*) n FROM roles`).get().n) {
  const add = (name, desc, sys, perms) => {
    const id = db.prepare(`INSERT INTO roles (name, description, is_system) VALUES (?, ?, ?)`).run(name, desc, sys).lastInsertRowid;
    for (const p of perms) db.prepare(`INSERT INTO role_permissions (role_id, permission) VALUES (?, ?)`).run(id, p);
  };
  add("Super Admin", "ทำได้ทุกอย่าง รวมถึงจัดการผู้ดูแลและบทบาท", 1, ALL_PERMS);
  add("Admin", "ดูภาพรวม ผู้ใช้ และส่งประกาศ", 0, ["dashboard.view", "users.view", "announcements.manage"]);
  add("Viewer", "ดูภาพรวมและผู้ใช้อย่างเดียว", 0, ["dashboard.view", "users.view"]);
}

export function rolePerms(roleId) {
  const r = db.prepare(`SELECT is_system FROM roles WHERE id = ?`).get(roleId);
  if (!r) return [];
  if (r.is_system) return ALL_PERMS.slice();                 // system role always has everything
  return db.prepare(`SELECT permission FROM role_permissions WHERE role_id = ?`).all(roleId).map((x) => x.permission);
}
export function listRoles() {
  return db.prepare(`
    SELECT r.id, r.name, r.description, r.is_system, r.created_at,
           (SELECT COUNT(*) FROM admin_users a WHERE a.role_id = r.id) AS admin_count
    FROM roles r ORDER BY r.is_system DESC, r.id
  `).all().map((r) => ({ ...r, permissions: rolePerms(r.id) }));
}
export function getRole(id) { return db.prepare(`SELECT * FROM roles WHERE id = ?`).get(id) || null; }
export function createRole({ name, description, permissions }) {
  const id = db.prepare(`INSERT INTO roles (name, description) VALUES (?, ?)`).run(name, description || null).lastInsertRowid;
  setRolePerms(id, permissions);
  return id;
}
export function updateRole(id, { name, description, permissions }) {
  if (name != null || description != null)
    db.prepare(`UPDATE roles SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ?`).run(name ?? null, description ?? null, id);
  if (permissions) setRolePerms(id, permissions);
}
function setRolePerms(id, perms) {
  db.prepare(`DELETE FROM role_permissions WHERE role_id = ?`).run(id);
  for (const p of new Set(perms || [])) if (ALL_PERMS.includes(p))
    db.prepare(`INSERT INTO role_permissions (role_id, permission) VALUES (?, ?)`).run(id, p);
}
export function deleteRole(id) {
  db.prepare(`DELETE FROM role_permissions WHERE role_id = ?`).run(id);
  db.prepare(`DELETE FROM roles WHERE id = ?`).run(id);
}

const ADMIN_COLS = `a.id, a.username, a.display_name, a.role_id, r.name AS role_name, a.active, a.must_change_pw, a.created_at, a.last_login_at`;
export function adminCount() { return db.prepare(`SELECT COUNT(*) n FROM admin_users`).get().n; }
export function listAdmins() {
  return db.prepare(`SELECT ${ADMIN_COLS} FROM admin_users a LEFT JOIN roles r ON r.id = a.role_id ORDER BY a.id`).all();
}
export function getAdmin(id) {
  return db.prepare(`SELECT ${ADMIN_COLS}, a.password_hash FROM admin_users a LEFT JOIN roles r ON r.id = a.role_id WHERE a.id = ?`).get(id) || null;
}
export function getAdminByUsername(username) {
  return db.prepare(`SELECT ${ADMIN_COLS}, a.password_hash FROM admin_users a LEFT JOIN roles r ON r.id = a.role_id WHERE a.username = ?`).get(username) || null;
}
export function createAdmin({ username, displayName, passwordHash, roleId, mustChange = true }) {
  return db.prepare(`INSERT INTO admin_users (username, display_name, password_hash, role_id, must_change_pw) VALUES (?, ?, ?, ?, ?)`)
    .run(username, displayName || null, passwordHash, roleId, mustChange ? 1 : 0).lastInsertRowid;
}
export function updateAdmin(id, { displayName, roleId, active }) {
  db.prepare(`UPDATE admin_users SET display_name = COALESCE(?, display_name), role_id = COALESCE(?, role_id), active = COALESCE(?, active) WHERE id = ?`)
    .run(displayName ?? null, roleId ?? null, active == null ? null : (active ? 1 : 0), id);
}
// mustChange: true when someone else set this password (reset / initial), so the owner must replace it.
export function setAdminPassword(id, passwordHash, mustChange = false) {
  db.prepare(`UPDATE admin_users SET password_hash = ?, must_change_pw = ? WHERE id = ?`).run(passwordHash, mustChange ? 1 : 0, id);
}
export function touchAdminLogin(id) { db.prepare(`UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?`).run(id); }
export function deleteAdmin(id) { db.prepare(`DELETE FROM admin_users WHERE id = ?`).run(id); }
// How many ACTIVE admins could still manage admins (guards against locking everyone out).
export function activeManagerCount() {
  return listAdmins().filter((a) => a.active && rolePerms(a.role_id).includes("admins.manage")).length;
}

export function audit(adminId, action, detail) {
  db.prepare(`INSERT INTO admin_audit (admin_id, action, detail) VALUES (?, ?, ?)`)
    .run(adminId ?? null, action, detail ? JSON.stringify(detail).slice(0, 1000) : null);
}
export function listAudit(limit = 200) {
  return db.prepare(`
    SELECT l.id, l.action, l.detail, l.created_at, a.username
    FROM admin_audit l LEFT JOIN admin_users a ON a.id = l.admin_id
    ORDER BY l.id DESC LIMIT ?
  `).all(limit);
}

/* ---------- Phone OTP ---------- */
export function getOtp(userId) {
  return db.prepare(`SELECT * FROM otp_codes WHERE user_id = ?`).get(userId) || null;
}
export function saveOtp({ userId, phone, codeHash, expiresAt, lastSentAt, windowStart, sends }) {
  db.prepare(`
    INSERT OR REPLACE INTO otp_codes (user_id, phone, code_hash, expires_at, attempts, last_sent_at, window_start, sends)
    VALUES (?, ?, ?, ?, 0, ?, ?, ?)
  `).run(userId, phone, codeHash, expiresAt, lastSentAt, windowStart, sends);
}
export function bumpOtpAttempts(userId) {
  db.prepare(`UPDATE otp_codes SET attempts = attempts + 1 WHERE user_id = ?`).run(userId);
}
export function deleteOtp(userId) {
  db.prepare(`DELETE FROM otp_codes WHERE user_id = ?`).run(userId);
}
export function setPhoneVerified(userId, phone) {
  db.prepare(`UPDATE users SET phone = ?, phone_verified_at = datetime('now') WHERE id = ?`).run(phone, userId);
}

/* ---------- Users ---------- */
export function upsertUser({ id, displayName, pictureUrl, email, isAdmin }) {
  db.prepare(`
    INSERT INTO users (id, display_name, picture_url, email, is_admin, last_login_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      display_name = COALESCE(excluded.display_name, users.display_name),   -- Apple sends the name only once
      picture_url  = excluded.picture_url,
      email        = COALESCE(excluded.email, users.email),
      is_admin     = MAX(users.is_admin, excluded.is_admin),
      last_login_at = datetime('now')
  `).run(id, displayName || null, pictureUrl || null, email || null, isAdmin ? 1 : 0);
  return getUser(id);
}
export function setAppleRefreshToken(id, token) {
  db.prepare(`UPDATE users SET apple_refresh_token = ? WHERE id = ?`).run(token, id);
}
export function getUser(id) {
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) || null;
}
/** Delete an end user and everything stored about them (Play and App Store rules: in-app account deletion). */
export function deleteUserData(id) {
  db.exec("BEGIN");
  try {
    for (const sql of [
      `DELETE FROM events WHERE user_id = ?`,
      `DELETE FROM announcement_reads WHERE user_id = ?`,
      `DELETE FROM otp_codes WHERE user_id = ?`,
      `DELETE FROM users WHERE id = ?`,
    ]) db.prepare(sql).run(id);
    // Leftover table from the dropped membership feature (exists on the live DB only).
    try { db.prepare(`DELETE FROM memberships WHERE user_id = ?`).run(id); } catch (_) {}
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
}
export function setAdmin(id, isAdmin) {
  db.prepare(`UPDATE users SET is_admin = ? WHERE id = ?`).run(isAdmin ? 1 : 0, id);
}

/* ---------- Store links (landing page download badges) ---------- */
// Also carries the public contact email shown on /privacy and /delete-account.
// playOn / appstoreOn: show that store's badge on the landing page at all (default on).
export function getStoreLinks() {
  return {
    play: getSetting("store_play", ""),
    appstore: getSetting("store_appstore", ""),
    playOn: getSetting("store_play_on", "1") === "1",
    appstoreOn: getSetting("store_appstore_on", "1") === "1",
    contact: getSetting("contact_email", ""),
  };
}
export function setStoreLinks({ play, appstore, contact, playOn, appstoreOn }) {
  const clean = {};
  for (const [k, v] of Object.entries({ play, appstore })) {
    const s = String(v || "").trim();
    if (s && !/^https:\/\/[^\s]+$/i.test(s)) return { error: "invalid_link" };
    clean[k] = s.slice(0, 500);
  }
  const mail = String(contact || "").trim();
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return { error: "invalid_email" };
  setSetting("store_play", clean.play);
  setSetting("store_appstore", clean.appstore);
  setSetting("contact_email", mail.slice(0, 200));
  if (playOn !== undefined) setSetting("store_play_on", playOn ? "1" : "0");
  if (appstoreOn !== undefined) setSetting("store_appstore_on", appstoreOn ? "1" : "0");
  return { links: getStoreLinks() };
}

/* ---------- Donations (PromptPay QR, any amount) ---------- */
// CRC-16/CCITT-FALSE as required by the EMVCo / Thai QR payment spec.
function crc16(s) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
const tlv = (id, v) => id + String(v.length).padStart(2, "0") + v;
/** PromptPay ID -> normalized { kind, value } or null. Mobile 0XXXXXXXXX, 13-digit ID, or 15-digit e-wallet. */
export function normalizePromptPay(input) {
  const d = String(input || "").replace(/\D/g, "");
  if (/^0\d{9}$/.test(d)) return { kind: "phone", value: d };
  if (/^66\d{9}$/.test(d)) return { kind: "phone", value: "0" + d.slice(2) };
  if (/^\d{13}$/.test(d)) return { kind: "id", value: d };
  if (/^\d{15}$/.test(d)) return { kind: "ewallet", value: d };
  return null;
}
/** Static PromptPay QR payload (payer types any amount). */
export function promptPayPayload(id) {
  const n = normalizePromptPay(id); if (!n) return null;
  const acct = n.kind === "phone" ? tlv("01", "0066" + n.value.slice(1)) : n.kind === "id" ? tlv("02", n.value) : tlv("03", n.value);
  const body = tlv("00", "01") + tlv("01", "11") + tlv("29", tlv("00", "A000000677010111") + acct) + tlv("58", "TH") + tlv("53", "764") + "6304";
  return body + crc16(body);
}
export function getDonate() {
  return {
    promptpay: getSetting("donate_promptpay", ""),
    name: getSetting("donate_name", ""),
    link: getSetting("donate_link", ""),
    stripeOn: getSetting("donate_stripe_on", "1") === "1",
    inAppOn: getSetting("donate_in_app", "1") === "1",   // donate button in the Android/iOS app (opens goodoo.tv)
  };
}
export function setDonate({ promptpay, name, link, stripeOn, inAppOn }) {
  if (stripeOn !== undefined) setSetting("donate_stripe_on", stripeOn ? "1" : "0");
  if (inAppOn !== undefined) setSetting("donate_in_app", inAppOn ? "1" : "0");
  const pp = String(promptpay || "").trim();
  if (pp && !normalizePromptPay(pp)) return { error: "invalid_promptpay" };
  const ln = String(link || "").trim();
  if (ln && !/^https:\/\/[^\s]+$/i.test(ln)) return { error: "invalid_link" };
  setSetting("donate_promptpay", pp ? normalizePromptPay(pp).value : "");
  setSetting("donate_name", String(name || "").trim().slice(0, 80));
  setSetting("donate_link", ln.slice(0, 500));
  return { donate: getDonate() };
}

/* ---------- Donations via Stripe Checkout (recorded from the webhook) ---------- */
db.exec(`
  CREATE TABLE IF NOT EXISTS donations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  TEXT NOT NULL UNIQUE,              -- Stripe Checkout Session id (cs_…)
    user_id     TEXT,                              -- GooDoo user (NULL = donated without signing in)
    amount      INTEGER NOT NULL,                  -- smallest unit (satang)
    currency    TEXT NOT NULL DEFAULT 'thb',
    status      TEXT NOT NULL,                     -- pending | paid | failed
    livemode    INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    paid_at     TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_donations_user ON donations(user_id);
`);
/** Upsert by Checkout Session id (webhooks can repeat or arrive out of order; 'paid' is final). */
export function recordDonation({ sessionId, userId, amount, currency, status, livemode }) {
  db.prepare(`
    INSERT INTO donations (session_id, user_id, amount, currency, status, livemode, paid_at)
    VALUES (?, ?, ?, ?, ?, ?, CASE WHEN ? = 'paid' THEN datetime('now') END)
    ON CONFLICT(session_id) DO UPDATE SET
      status  = CASE WHEN donations.status = 'paid' THEN 'paid' ELSE excluded.status END,
      paid_at = COALESCE(donations.paid_at, excluded.paid_at),
      user_id = COALESCE(donations.user_id, excluded.user_id)
  `).run(sessionId, userId && getUser(userId) ? userId : null, Math.round(amount) || 0,
    String(currency || "thb").toLowerCase(), status, livemode ? 1 : 0, status);
  return db.prepare(`SELECT * FROM donations WHERE session_id = ?`).get(sessionId);
}
/** Recent donations with the donor's name (live payments first-class; test ones flagged). */
export function listDonations(limit = 200) {
  return db.prepare(`
    SELECT d.*, u.display_name, u.picture_url FROM donations d
    LEFT JOIN users u ON u.id = d.user_id
    ORDER BY d.id DESC LIMIT ?`).all(limit);
}
export function donationSummary() {
  return db.prepare(`
    SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total, COUNT(DISTINCT user_id) AS donors
    FROM donations WHERE status = 'paid' AND livemode = 1`).get();
}
export function userDonations(userId) {
  return db.prepare(`SELECT amount, currency, status, livemode, created_at, paid_at FROM donations WHERE user_id = ? ORDER BY id DESC`).all(userId);
}
/** A supporter = at least one paid, live donation. */
export const isDonor = (userId) => !!db.prepare(`SELECT 1 FROM donations WHERE user_id = ? AND status = 'paid' AND livemode = 1 LIMIT 1`).get(userId);

/* ---------- Events ---------- */
export function logEvent(userId, type, meta) {
  db.prepare(`INSERT INTO events (user_id, type, meta) VALUES (?, ?, ?)`)
    .run(userId, String(type).slice(0, 60), meta ? JSON.stringify(meta).slice(0, 2000) : null);
}

/* ---------- Admin: overview & per-user stats ---------- */
export function overview() {
  const totalUsers = db.prepare(`SELECT COUNT(*) n FROM users`).get().n;
  const totalEvents = db.prepare(`SELECT COUNT(*) n FROM events`).get().n;
  const activeToday = db.prepare(
    `SELECT COUNT(DISTINCT user_id) n FROM events WHERE created_at >= datetime('now','-1 day')`
  ).get().n;
  const eventsToday = db.prepare(
    `SELECT COUNT(*) n FROM events WHERE created_at >= datetime('now','-1 day')`
  ).get().n;
  return { totalUsers, totalEvents, activeToday, eventsToday };
}

export function listUsersWithStats() {
  return db.prepare(`
    SELECT u.id, u.display_name, u.picture_url, u.email, u.phone, u.phone_verified_at,
           u.is_admin, u.created_at, u.last_login_at,
           COUNT(e.id) AS event_count,
           MAX(e.created_at) AS last_active,
           COUNT(DISTINCT substr(e.created_at,1,10)) AS active_days,
           (SELECT COALESCE(SUM(d.amount), 0) FROM donations d
             WHERE d.user_id = u.id AND d.status = 'paid' AND d.livemode = 1) AS donated
    FROM users u
    LEFT JOIN events e ON e.user_id = u.id
    GROUP BY u.id
    ORDER BY (last_active IS NULL), last_active DESC
  `).all();
}

export function userDetail(id) {
  const row = getUser(id);
  if (!row) return null;
  const { apple_refresh_token, ...user } = row;   // a secret: never sent to the admin pages
  const byType = db.prepare(`
    SELECT type, COUNT(*) AS n, MAX(created_at) AS last
    FROM events WHERE user_id = ? GROUP BY type ORDER BY n DESC
  `).all(id);
  const recent = db.prepare(`
    SELECT type, meta, created_at FROM events
    WHERE user_id = ? ORDER BY created_at DESC LIMIT 100
  `).all(id);
  const daily = db.prepare(`
    SELECT substr(created_at,1,10) AS day, COUNT(*) AS n
    FROM events WHERE user_id = ?
    GROUP BY day ORDER BY day DESC LIMIT 30
  `).all(id);
  const total = db.prepare(`SELECT COUNT(*) n FROM events WHERE user_id = ?`).get(id).n;
  // What they opened / watched / listened to, per item: plays, last time, and listening seconds.
  const content = db.prepare(`
    SELECT type, COALESCE(json_extract(meta, '$.name'), '') AS name,
           COUNT(*) AS n, MAX(created_at) AS last,
           SUM(COALESCE(json_extract(meta, '$.secs'), 0)) AS secs
    FROM events
    WHERE user_id = ? AND type IN ('open_service','play_video','play_channel','play_station','play_podcast','listen_time','play_local')
    GROUP BY type, name
    ORDER BY n DESC
  `).all(id);
  return { user, total, byType, daily, recent, content, donations: userDonations(id) };
}

/* ---------- Announcements (admin -> users) ---------- */
export function createAnnouncement({ title, body, createdBy }) {
  const info = db.prepare(
    `INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)`
  ).run(String(title).slice(0, 200), String(body).slice(0, 4000), createdBy || null);
  return db.prepare(`SELECT * FROM announcements WHERE id = ?`).get(info.lastInsertRowid);
}
export function listAnnouncements({ activeOnly = false } = {}) {
  const where = activeOnly ? `WHERE a.active = 1` : ``;
  return db.prepare(`
    SELECT a.*, (SELECT COUNT(*) FROM announcement_reads r WHERE r.announcement_id = a.id) AS read_count
    FROM announcements a ${where} ORDER BY a.created_at DESC
  `).all();
}
export function setAnnouncementActive(id, active) {
  db.prepare(`UPDATE announcements SET active = ? WHERE id = ?`).run(active ? 1 : 0, id);
}
export function deleteAnnouncement(id) {
  db.prepare(`DELETE FROM announcements WHERE id = ?`).run(id);
}
export function announcementsForUser(userId) {
  return db.prepare(`
    SELECT a.id, a.title, a.body, a.created_at,
           (r.user_id IS NOT NULL) AS is_read
    FROM announcements a
    LEFT JOIN announcement_reads r ON r.announcement_id = a.id AND r.user_id = ?
    WHERE a.active = 1
    ORDER BY a.created_at DESC
  `).all(userId);
}
export function markAnnouncementRead(id, userId) {
  db.prepare(`
    INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)
  `).run(id, userId);
}
