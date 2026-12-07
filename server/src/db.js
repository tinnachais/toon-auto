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
// Membership (unlocks the in-app "ดูในแอพ" tab). plan: monthly | yearly | lifetime | NULL.
// member_until: end of a monthly/yearly membership (UTC 'YYYY-MM-DD HH:MM:SS'); NULL for lifetime.
try { db.exec(`ALTER TABLE users ADD COLUMN plan TEXT`); } catch (_) {}
try { db.exec(`ALTER TABLE users ADD COLUMN member_until TEXT`); } catch (_) {}
db.exec(`
  CREATE TABLE IF NOT EXISTS memberships (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT NOT NULL,
    action      TEXT NOT NULL,          -- grant | revoke
    plan        TEXT,
    amount      INTEGER,                -- baht
    until       TEXT,                   -- resulting member_until (NULL = lifetime / revoked)
    note        TEXT,
    created_by  TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships(user_id);

  CREATE TABLE IF NOT EXISTS app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT
  );
`);

export function getSetting(key, fallback = null) {
  const r = db.prepare(`SELECT value FROM app_settings WHERE key = ?`).get(key);
  return r ? r.value : fallback;
}
export function setSetting(key, value) {
  db.prepare(`INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run(key, String(value));
}
/** Paywall on "ดูในแอพ": off until the team switches it on in admin (no payment channel yet). */
export const paywallOn = () => getSetting("paywall", "0") === "1";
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
  "members.manage": "เปิด/ต่ออายุ/ยกเลิกสมาชิก",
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
      display_name = excluded.display_name,
      picture_url  = excluded.picture_url,
      email        = COALESCE(excluded.email, users.email),
      is_admin     = MAX(users.is_admin, excluded.is_admin),
      last_login_at = datetime('now')
  `).run(id, displayName || null, pictureUrl || null, email || null, isAdmin ? 1 : 0);
  return getUser(id);
}
export function getUser(id) {
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) || null;
}
export function setAdmin(id, isAdmin) {
  db.prepare(`UPDATE users SET is_admin = ? WHERE id = ?`).run(isAdmin ? 1 : 0, id);
}

/* ---------- Membership ---------- */
// Default prices (THB); admins can override them, stored as JSON in app_settings "plan_prices".
const PLAN_DEFAULTS = {
  monthly:  { price: 10, months: 1,  label: "รายเดือน" },
  yearly:   { price: 50, months: 12, label: "รายปี" },
  lifetime: { price: 100, months: null, label: "ครั้งเดียว (ตลอดชีพ)" },
};
// Stripe's minimum charge in THB is 10.
export const PRICE_MIN = 10, PRICE_MAX = 100000;

export function getPlans() {
  let over = {};
  try { over = JSON.parse(getSetting("plan_prices", "{}")) || {}; } catch (_) {}
  const out = {};
  for (const [k, p] of Object.entries(PLAN_DEFAULTS)) {
    out[k] = { ...p, price: Number.isInteger(over[k]) ? over[k] : p.price };
  }
  return out;
}
/** prices: { monthly, yearly, lifetime } whole baht. Returns the new plans, or null if invalid. */
export function setPlanPrices(prices) {
  const clean = {};
  for (const k of Object.keys(PLAN_DEFAULTS)) {
    const v = Number(prices?.[k]);
    if (!Number.isInteger(v) || v < PRICE_MIN || v > PRICE_MAX) return null;
    clean[k] = v;
  }
  setSetting("plan_prices", JSON.stringify(clean));
  return getPlans();
}

/** { active, plan, until } for a users row. Admin LINE users always count as members. */
export function memberStatus(u) {
  if (!u) return { active: false, plan: null, until: null };
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  const active = !!u.is_admin || u.plan === "lifetime" || (!!u.plan && !!u.member_until && u.member_until > now);
  return { active, plan: u.plan || null, until: u.plan === "lifetime" ? null : (u.member_until || null) };
}

/** Grant or extend a plan. Monthly/yearly add on top of any time still left. */
export function grantMembership(userId, plan, { note, by, amount } = {}) {
  const p = getPlans()[plan];
  const u = getUser(userId);
  if (!p || !u) return null;
  let until = null;
  if (p.months) {
    if (u.plan === "lifetime") return memberStatus(u);           // already lifetime: nothing to extend
    until = db.prepare(`
      SELECT datetime(CASE WHEN ? IS NOT NULL AND ? > datetime('now') THEN ? ELSE datetime('now') END, ?) AS t
    `).get(u.member_until, u.member_until, u.member_until, `+${p.months} months`).t;
  }
  db.prepare(`UPDATE users SET plan = ?, member_until = ? WHERE id = ?`).run(plan, until, userId);
  db.prepare(`INSERT INTO memberships (user_id, action, plan, amount, until, note, created_by) VALUES (?, 'grant', ?, ?, ?, ?, ?)`)
    .run(userId, plan, amount ?? p.price, until, note || null, by || null);
  return memberStatus(getUser(userId));
}

export function revokeMembership(userId, { note, by } = {}) {
  if (!getUser(userId)) return null;
  db.prepare(`UPDATE users SET plan = NULL, member_until = NULL WHERE id = ?`).run(userId);
  db.prepare(`INSERT INTO memberships (user_id, action, note, created_by) VALUES (?, 'revoke', ?, ?)`)
    .run(userId, note || null, by || null);
  return memberStatus(getUser(userId));
}

export function membershipHistory(userId) {
  return db.prepare(`SELECT action, plan, amount, until, note, created_by, created_at FROM memberships WHERE user_id = ? ORDER BY id DESC LIMIT 50`).all(userId);
}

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
           u.is_admin, u.created_at, u.last_login_at, u.plan, u.member_until,
           COUNT(e.id) AS event_count,
           MAX(e.created_at) AS last_active,
           COUNT(DISTINCT substr(e.created_at,1,10)) AS active_days
    FROM users u
    LEFT JOIN events e ON e.user_id = u.id
    GROUP BY u.id
    ORDER BY (last_active IS NULL), last_active DESC
  `).all();
}

export function userDetail(id) {
  const user = getUser(id);
  if (!user) return null;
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
  return { user, total, byType, daily, recent, member: memberStatus(user), memberships: membershipHistory(id) };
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
