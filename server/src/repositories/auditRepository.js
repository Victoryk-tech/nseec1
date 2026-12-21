import { query } from "../config/db.js";
import { toApi, Where, likePattern } from "../db/sql.js";

/** userId is returned "populated" ({ _id, name, … }) as the old API did. */
const select = (userFields) => `
  select a.*,
    case when u.id is null then null else json_build_object(${userFields}) end as user_obj
  from audit_logs a left join users u on u.id = a.user_id`;

const FULL_USER = "'_id', u.id, 'id', u.id, 'name', u.name, 'email', u.email, 'role', u.role, 'avatar', u.avatar";
const BRIEF_USER = "'_id', u.id, 'id', u.id, 'name', u.name, 'avatar', u.avatar";

function shape(row, populate = true) {
  if (!row) return null;
  const { user_obj, ...rest } = row;
  const out = toApi(rest);
  if (populate) out.userId = user_obj;
  return out;
}

export async function create(entry) {
  await query(
    `insert into audit_logs (user_id, user_name, user_email, user_role, action, resource, resource_id,
                             details, ip_address, user_agent, status, error_message, duration)
     values ((select id from users where id = $1), $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13)`,
    [
      entry.userId ? String(entry.userId) : null, entry.userName ?? null, entry.userEmail ?? null,
      entry.userRole ?? null, entry.action, entry.resource, entry.resourceId ? String(entry.resourceId) : null,
      entry.details === undefined ? null : JSON.stringify(entry.details), entry.ipAddress ?? null,
      entry.userAgent ?? null, entry.status || "success", entry.errorMessage ?? null,
      Number.isFinite(entry.duration) ? Math.round(entry.duration) : null,
    ]
  );
}

const filters = ({ userId, action, resource, status, search, from, to } = {}) => {
  const w = new Where();
  w.addIf(userId, "a.user_id = ?");
  w.addIf(action, "a.action = ?");
  w.addIf(resource, "a.resource = ?");
  w.addIf(status, "a.status = ?");
  if (search) {
    const p = likePattern(search);
    w.add("a.user_name ilike ? or a.user_email ilike ? or a.resource ilike ?", p, p, p);
  }
  if (from) w.add("a.created_at >= ?", new Date(from));
  if (to) w.add("a.created_at <= ?", new Date(to));
  return w;
};

export async function list(filter, { limit, skip }) {
  const w = filters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `${select(FULL_USER)} ${w.sql} order by a.created_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from audit_logs a ${filters(filter).sql}`, countParams);
  return { data: rows.map((r) => shape(r)), total: c[0].n };
}

/** A user's own activity (userId left as the plain id, as before). */
export async function listForUser(userId, { limit, skip }) {
  const [{ rows }, { rows: c }] = await Promise.all([
    query("select * from audit_logs where user_id = $1 order by created_at desc limit $2 offset $3", [userId, limit, skip]),
    query("select count(*)::int as n from audit_logs where user_id = $1", [userId]),
  ]);
  return { data: rows.map((r) => toApi(r)), total: c[0].n };
}

/** Last 7 days, newest first, for the dashboard home. */
export async function recent(limit = 15) {
  const { rows } = await query(
    `${select(BRIEF_USER)} where a.created_at >= now() - interval '7 days' order by a.created_at desc limit $1`,
    [limit]
  );
  return rows.map((r) => shape(r));
}

export async function stats30d() {
  const since = "now() - interval '30 days'";
  const [{ rows: totals }, { rows: topActions }, { rows: topUsers }] = await Promise.all([
    query(`
      select count(*)::int as total,
             count(*) filter (where status = 'failure')::int as failures,
             count(*) filter (where action = 'LOGIN' and status = 'success')::int as logins
      from audit_logs where created_at >= ${since}`),
    query(`
      select action as "_id", count(*)::int as count from audit_logs
      where created_at >= ${since} group by action order by count desc limit 8`),
    query(`
      select user_id as "_id", min(user_name) as name, min(user_email) as email, count(*)::int as count
      from audit_logs where user_id is not null and created_at >= ${since}
      group by user_id order by count desc limit 5`),
  ]);
  return { ...totals[0], topActions, topUsers };
}

export async function bulkDelete(ids) {
  const { rowCount } = await query("delete from audit_logs where id = any($1)", [ids]);
  return rowCount;
}
