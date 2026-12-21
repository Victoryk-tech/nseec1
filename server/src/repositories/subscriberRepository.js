import { query } from "../config/db.js";
import { toApi, toApiList, Where, likePattern, updateSql, toStringArray } from "../db/sql.js";

// The unsubscribe token is a secret link credential — never sent to the dashboard.
const OMIT = ["unsubscribe_token"];
const shape = (row) => toApi(row, { omit: OMIT });
const normEmail = (email) => String(email || "").trim().toLowerCase();

const filters = ({ status, search } = {}) => {
  const w = new Where();
  w.addIf(status, "status = ?");
  if (search) w.add("name ilike ? or email ilike ?", likePattern(search), likePattern(search));
  return w;
};

export async function list(filter, { limit, skip }) {
  const w = filters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `select * from subscribers ${w.sql} order by created_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from subscribers ${filters(filter).sql}`, countParams);
  return { data: toApiList(rows, { omit: OMIT }), total: c[0].n };
}

export async function getById(id) {
  const { rows } = await query("select * from subscribers where id = $1", [id]);
  return shape(rows[0]);
}

export async function getByEmail(email) {
  const { rows } = await query("select * from subscribers where lower(email) = $1", [normEmail(email)]);
  return shape(rows[0]);
}

/** Returns `{ subscriber, unsubscribeToken }` — the token is only needed for the welcome email. */
export async function create({ email, name, source, ipAddress }) {
  const { rows } = await query(
    `insert into subscribers (email, name, source, ip_address) values ($1, $2, coalesce($3, 'website'), $4) returning *`,
    [normEmail(email), name ? String(name).trim() : null, source ? String(source).trim() : null, ipAddress || null]
  );
  return { subscriber: shape(rows[0]), unsubscribeToken: rows[0].unsubscribe_token };
}

export async function reactivate(id, name) {
  const { rows } = await query(
    `update subscribers set status = 'active', unsubscribed_at = null, name = coalesce($2, name)
     where id = $1 returning *`,
    [id, name ? String(name).trim() : null]
  );
  return shape(rows[0]);
}

export async function update(id, patch) {
  const clean = { ...patch };
  if ("tags" in clean) clean.tags = toStringArray(clean.tags);
  const stmt = updateSql("subscribers", id, clean, ["name", "status", "source", "tags", "notes"]);
  if (!stmt) return getById(id);
  const { rows } = await query(stmt.text, stmt.params);
  return shape(rows[0]);
}

export async function remove(id) {
  const { rowCount } = await query("delete from subscribers where id = $1", [id]);
  return rowCount > 0;
}

export async function stats() {
  const { rows } = await query(`
    select count(*)::int as total,
           count(*) filter (where status = 'active')::int as active,
           count(*) filter (where status = 'unsubscribed')::int as unsubscribed,
           count(*) filter (where status = 'bounced')::int as bounced,
           count(*) filter (where created_at >= date_trunc('month', now()))::int as this_month,
           count(*) filter (where created_at >= now() - interval '30 days')::int as last_30_days
    from subscribers`);
  return rows[0];
}

/** Daily sign-ups for the last 7 days: [{ _id: 'YYYY-MM-DD', count }]. */
export async function growthLast7Days() {
  const { rows } = await query(`
    select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as "_id", count(*)::int as count
    from subscribers where created_at >= now() - interval '7 days'
    group by 1 order by 1`);
  return rows;
}

export async function unsubscribeByToken(token) {
  const { rows } = await query("select * from subscribers where unsubscribe_token = $1", [token]);
  const sub = rows[0];
  if (!sub) return { found: false };
  if (sub.status === "unsubscribed") return { found: true, already: true, subscriber: shape(sub) };
  const { rows: updated } = await query(
    "update subscribers set status = 'unsubscribed', unsubscribed_at = now() where id = $1 returning *",
    [sub.id]
  );
  return { found: true, already: false, subscriber: shape(updated[0]) };
}

export async function exportRows(status) {
  const { rows } = await query(
    `select name, email, status, source, created_at from subscribers ${status ? "where status = $1" : ""}
     order by created_at desc`,
    status ? [status] : []
  );
  return rows;
}

/** Everyone who should receive announcement emails: active subscribers + anyone who contacted us. */
export async function announcementRecipients() {
  const { rows } = await query(`
    select lower(email) as email from subscribers where status = 'active'
    union
    select lower(email) from contacts`);
  return rows.map((r) => r.email).filter(Boolean);
}

/** Bulk delete / unsubscribe / reactivate. Returns the number of rows affected. */
export async function bulk(action, ids) {
  if (action === "delete") {
    const { rowCount } = await query("delete from subscribers where id = any($1)", [ids]);
    return rowCount;
  }
  const { rowCount } = await query(
    `update subscribers set status = $2,
       unsubscribed_at = case when $2 = 'unsubscribed' then now() else null end
     where id = any($1)`,
    [ids, action === "unsubscribe" ? "unsubscribed" : "active"]
  );
  return rowCount;
}
