import crypto from "crypto";
import bcrypt from "bcryptjs";
import { query, transaction } from "../config/db.js";
import { toApi, toApiList, Where, likePattern, updateSql } from "../db/sql.js";

const BCRYPT_ROUNDS = 12;
const MAX_SESSIONS = 5;

// Never leave the server.
const SECRET_COLUMNS = [
  "password_hash", "password_reset_token", "password_reset_expires",
  "mfa_code", "mfa_code_expires", "mfa_code_sent_at", "mfa_attempts",
];

export const toPublicUser = (row) => toApi(row, { omit: SECRET_COLUMNS });
const normEmail = (email) => String(email || "").trim().toLowerCase();
const hashToken = (token) => crypto.createHash("sha256").update(String(token)).digest("hex");
const trimOrNull = (v) => (v === undefined ? undefined : v === null ? null : String(v).trim() || null);

// ── Reads ────────────────────────────────────────────────────────────────────
export async function getById(id) {
  const { rows } = await query("select * from users where id = $1", [id]);
  return toPublicUser(rows[0]);
}

/** For login: the public user plus their password hash. */
export async function getByEmailWithHash(email) {
  const { rows } = await query("select * from users where lower(email) = $1", [normEmail(email)]);
  if (!rows[0]) return null;
  return { user: toPublicUser(rows[0]), passwordHash: rows[0].password_hash };
}

export async function getByEmail(email) {
  const { rows } = await query("select * from users where lower(email) = $1", [normEmail(email)]);
  return toPublicUser(rows[0]);
}

export async function verifyPassword(userId, plain) {
  const { rows } = await query("select password_hash from users where id = $1", [userId]);
  if (!rows[0] || !plain) return false;
  return bcrypt.compare(String(plain), rows[0].password_hash);
}

export async function list({ role, isActive, search } = {}, { limit, skip }) {
  const w = new Where();
  w.addIf(role, "role = ?");
  if (isActive !== undefined) w.add("is_active = ?", isActive);
  if (search) w.add("name ilike ? or email ilike ?", likePattern(search), likePattern(search));
  const countParams = [...w.params];
  const { rows } = await query(
    `select * from users ${w.sql} order by created_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from users ${w.sql}`, countParams);
  return { data: toApiList(rows, { omit: SECRET_COLUMNS }), total: c[0].n };
}

export async function count({ isActive } = {}) {
  const { rows } = await query(
    `select count(*)::int as n from users ${isActive === undefined ? "" : "where is_active = $1"}`,
    isActive === undefined ? [] : [isActive]
  );
  return rows[0].n;
}

/** Ids of active users holding any of `roles` (for dashboard notifications). */
export async function activeIdsByRoles(roles, excludeId = null) {
  const { rows } = await query(
    "select id from users where role = any($1) and is_active and ($2::text is null or id <> $2)",
    [roles, excludeId ? String(excludeId) : null]
  );
  return rows.map((r) => r.id);
}

// ── Writes ───────────────────────────────────────────────────────────────────
export async function create({ name, email, password, role, department, phone, requiresPasswordChange = false }) {
  const passwordHash = await bcrypt.hash(String(password), BCRYPT_ROUNDS);
  const { rows } = await query(
    `insert into users (name, email, password_hash, role, department, phone, requires_password_change)
     values ($1, $2, $3, coalesce($4, 'viewer'), $5, $6, $7) returning *`,
    [String(name).trim(), normEmail(email), passwordHash, role || null, trimOrNull(department) ?? null,
      trimOrNull(phone) ?? null, requiresPasswordChange]
  );
  return toPublicUser(rows[0]);
}

const UPDATABLE = ["name", "role", "department", "phone", "isActive", "avatar"];

export async function update(id, patch) {
  const clean = { ...patch };
  for (const k of ["name", "department", "phone"]) if (k in clean) clean[k] = trimOrNull(clean[k]);
  if ("isActive" in clean) clean.isActive = clean.isActive === true || clean.isActive === "true";
  const stmt = updateSql("users", id, clean, UPDATABLE);
  if (!stmt) return getById(id);
  const { rows } = await query(stmt.text, stmt.params);
  return toPublicUser(rows[0]);
}

/**
 * Set a new password (hashing it) and clear any forced-change flag.
 * `endSessions` revokes every refresh token — used by the forgot-password
 * reset so a stolen session can't outlive the reset.
 */
export async function setPassword(id, plain, { endSessions = false } = {}) {
  const passwordHash = await bcrypt.hash(String(plain), BCRYPT_ROUNDS);
  return transaction(async (db) => {
    const { rows } = await db.query(
      `update users set password_hash = $1, password_changed_at = now(), requires_password_change = false,
              password_reset_token = null, password_reset_expires = null
       where id = $2 returning *`,
      [passwordHash, id]
    );
    if (endSessions) await db.query("delete from refresh_tokens where user_id = $1", [id]);
    return toPublicUser(rows[0]);
  });
}

export async function recordLogin(id) {
  const { rows } = await query(
    "update users set last_login = now(), login_count = login_count + 1 where id = $1 returning *",
    [id]
  );
  return toPublicUser(rows[0]);
}

export async function remove(id) {
  const { rows } = await query("delete from users where id = $1 returning *", [id]);
  return toPublicUser(rows[0]);
}

// ── Email one-time codes ─────────────────────────────────────────────────────
export const MFA_MAX_ATTEMPTS = 5;

/** Store a fresh hashed code (resets the wrong-guess counter). */
export async function setMfaCode(id, codeHash, expires) {
  await query(
    `update users set mfa_code = $1, mfa_code_expires = $2, mfa_code_sent_at = now(), mfa_attempts = 0
     where id = $3`,
    [codeHash, expires, id]
  );
}

export async function getMfaCode(id) {
  const { rows } = await query(
    "select mfa_code, mfa_code_expires, mfa_code_sent_at, mfa_attempts from users where id = $1",
    [id]
  );
  const r = rows[0];
  return r ? { code: r.mfa_code, expires: r.mfa_code_expires, sentAt: r.mfa_code_sent_at, attempts: r.mfa_attempts } : null;
}

/**
 * Record a wrong guess. After MFA_MAX_ATTEMPTS the code is destroyed so it
 * can't be brute-forced; returns the number of attempts left.
 */
export async function recordFailedMfaAttempt(id) {
  const { rows } = await query(
    `update users set mfa_attempts = mfa_attempts + 1,
       mfa_code = case when mfa_attempts + 1 >= $2 then null else mfa_code end,
       mfa_code_expires = case when mfa_attempts + 1 >= $2 then null else mfa_code_expires end
     where id = $1 returning mfa_attempts`,
    [id, MFA_MAX_ATTEMPTS]
  );
  return Math.max(0, MFA_MAX_ATTEMPTS - (rows[0]?.mfa_attempts ?? MFA_MAX_ATTEMPTS));
}

export async function clearMfaCode(id) {
  await query("update users set mfa_code = null, mfa_code_expires = null, mfa_attempts = 0 where id = $1", [id]);
}

// ── Refresh-token sessions (stored hashed) ───────────────────────────────────
/** Store a new session token, keeping only the newest MAX_SESSIONS per user. */
export async function addRefreshToken(userId, token, device) {
  await transaction(async (db) => {
    await db.query("insert into refresh_tokens (user_id, token_hash, device) values ($1, $2, $3)", [
      userId, hashToken(token), device ? String(device).substring(0, 100) : null,
    ]);
    await db.query(
      `delete from refresh_tokens where user_id = $1 and id not in (
         select id from refresh_tokens where user_id = $1 order by created_at desc, id desc limit $2)`,
      [userId, MAX_SESSIONS]
    );
  });
}

export async function findRefreshToken(userId, token) {
  const { rows } = await query("select device from refresh_tokens where user_id = $1 and token_hash = $2", [
    userId, hashToken(token),
  ]);
  return rows[0] || null;
}

/** Atomically swap a used refresh token for a new one. Returns false if the old one was already gone. */
export async function rotateRefreshToken(userId, oldToken, newToken, device) {
  return transaction(async (db) => {
    const { rowCount } = await db.query("delete from refresh_tokens where user_id = $1 and token_hash = $2", [
      userId, hashToken(oldToken),
    ]);
    if (!rowCount) return false;
    await db.query("insert into refresh_tokens (user_id, token_hash, device) values ($1, $2, $3)", [
      userId, hashToken(newToken), device || null,
    ]);
    return true;
  });
}

export async function removeRefreshToken(userId, token) {
  await query("delete from refresh_tokens where user_id = $1 and token_hash = $2", [userId, hashToken(token)]);
}

export { hashToken as hashRefreshToken };
