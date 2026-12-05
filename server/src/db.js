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
  return { user, total, byType, daily, recent };
}

/* ---------- Announcements (admin -> users) ---------- */
export function createAnnouncement({ title, body, createdBy }) {
  const info = db.prepare(
    `INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)`
  ).run(String(title).slice(0, 200), String(body).slice(0, 4000), createdBy || null);
  return db.prepare(`SELECT * FROM announcements WHERE id = ?`).get(info.lastInsertRowid);
}
export function listAnnouncements({ activeOnly = false } = {}) {
  const where = activeOnly ? `WHERE active = 1` : ``;
  return db.prepare(`SELECT * FROM announcements ${where} ORDER BY created_at DESC`).all();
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
