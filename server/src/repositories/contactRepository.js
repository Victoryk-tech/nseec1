import { query, transaction } from "../config/db.js";
import { toApi, Where, likePattern, updateSql } from "../db/sql.js";

// Contact + its assigned user + replies (with sender), shaped like the old populated documents.
const SELECT_FULL = `
  select c.*,
    case when au.id is null then null
         else json_build_object('_id', au.id, 'id', au.id, 'name', au.name, 'email', au.email) end as assigned_user,
    coalesce((
      select json_agg(json_build_object(
               '_id', r.id, 'message', r.message, 'sentAt', r.sent_at,
               'sentBy', case when ru.id is null then null
                              else json_build_object('_id', ru.id, 'id', ru.id, 'name', ru.name) end)
             order by r.sent_at)
      from contact_replies r left join users ru on ru.id = r.sent_by
      where r.contact_id = c.id), '[]'::json) as replies
  from contacts c
  left join users au on au.id = c.assigned_to`;

function shape(row) {
  if (!row) return null;
  const { assigned_user, ...rest } = row;
  return { ...toApi(rest), assignedTo: assigned_user };
}

const filters = ({ status, priority, search } = {}) => {
  const w = new Where();
  w.addIf(status, "c.status = ?");
  w.addIf(priority, "c.priority = ?");
  if (search) {
    const p = likePattern(search);
    w.add("c.name ilike ? or c.email ilike ? or c.subject ilike ?", p, p, p);
  }
  return w;
};

export async function create({ name, email, subject, message, ipAddress, userAgent }) {
  const { rows } = await query(
    `insert into contacts (name, email, subject, message, ip_address, user_agent)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [String(name).trim(), String(email).trim().toLowerCase(), String(subject).trim(), message, ipAddress, userAgent]
  );
  return getById(rows[0].id);
}

export async function getById(id) {
  const { rows } = await query(`${SELECT_FULL} where c.id = $1`, [id]);
  return shape(rows[0]);
}

export async function list(filter, { limit, skip }) {
  const w = filters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `${SELECT_FULL} ${w.sql} order by c.created_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from contacts c ${filters(filter).sql}`, countParams);
  return { data: rows.map(shape), total: c[0].n };
}

/** Opening a message in the dashboard marks it read. */
export async function getAndMarkRead(id) {
  const { rowCount } = await query("update contacts set status = 'read' where id = $1", [id]);
  return rowCount ? getById(id) : null;
}

export async function update(id, patch) {
  const stmt = updateSql("contacts", id, patch, ["status", "priority", "notes", "assignedTo"]);
  if (stmt) {
    const { rowCount } = await query(stmt.text.replace(" returning *", ""), stmt.params);
    if (!rowCount) return null;
  }
  return getById(id);
}

export async function remove(id) {
  const { rowCount } = await query("delete from contacts where id = $1", [id]);
  return rowCount > 0;
}

export async function stats() {
  const { rows } = await query(`
    select count(*)::int as total,
           count(*) filter (where status = 'new')::int as new,
           count(*) filter (where status = 'read')::int as read,
           count(*) filter (where status = 'replied')::int as replied,
           count(*) filter (where status = 'archived')::int as archived,
           count(*) filter (where status in ('new', 'read'))::int as unreplied,
           count(*) filter (where created_at >= now() - interval '7 days')::int as new_this_week
    from contacts`);
  return rows[0];
}

/** Bulk status change or delete. Returns the number of rows affected. */
export async function bulk(action, ids) {
  if (action === "delete") {
    const { rowCount } = await query("delete from contacts where id = any($1)", [ids]);
    return rowCount;
  }
  const { rowCount } = await query("update contacts set status = $2 where id = any($1)", [ids, action]);
  return rowCount;
}
