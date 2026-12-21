import { query } from "../config/db.js";
import { toApi, toApiList } from "../db/sql.js";

const FIELDS = ["type", "title", "message", "link", "actorId", "actorName", "actorRole", "resource", "resourceId"];

/** Insert the same notification for many recipients in one statement. */
export async function createForRecipients(recipientIds, data) {
  if (!recipientIds.length) return;
  const params = [recipientIds, ...FIELDS.map((f) => (data[f] === undefined ? null : String(data[f])))];
  await query(
    `insert into notifications (recipient_id, type, title, message, link, actor_id, actor_name, actor_role, resource, resource_id)
     select r, $2, $3, $4, $5,
            (select id from users where id = $6),  -- actor may since have been deleted
            $7, $8, $9, $10
     from unnest($1::text[]) as r`,
    params
  );
}

/** `types` (optional) limits the list to those notification types — the page's category filter. */
export async function list(recipientId, { unread, types }, { limit, skip }) {
  const typeFilter = types?.length ? types : null;
  const cond = `recipient_id = $1 ${unread ? "and not is_read" : ""} and ($2::text[] is null or type = any($2))`;
  const [{ rows }, { rows: total }, { rows: c }] = await Promise.all([
    query(`select * from notifications where ${cond} order by created_at desc limit $3 offset $4`, [
      recipientId, typeFilter, limit, skip,
    ]),
    query(`select count(*)::int as n from notifications where ${cond}`, [recipientId, typeFilter]),
    query("select count(*)::int as unread from notifications where recipient_id = $1 and not is_read", [recipientId]),
  ]);
  return { data: toApiList(rows), total: total[0].n, unreadCount: c[0].unread };
}

export async function unreadCount(recipientId) {
  const { rows } = await query(
    "select count(*)::int as n from notifications where recipient_id = $1 and not is_read",
    [recipientId]
  );
  return rows[0].n;
}

export async function markRead(id, recipientId) {
  const { rows } = await query(
    "update notifications set is_read = true where id = $1 and recipient_id = $2 returning *",
    [id, recipientId]
  );
  return toApi(rows[0]);
}

export async function markAllRead(recipientId) {
  await query("update notifications set is_read = true where recipient_id = $1 and not is_read", [recipientId]);
}

export async function remove(id, recipientId) {
  const { rowCount } = await query("delete from notifications where id = $1 and recipient_id = $2", [id, recipientId]);
  return rowCount > 0;
}

export async function clearRead(recipientId) {
  await query("delete from notifications where recipient_id = $1 and is_read", [recipientId]);
}

// ── Notification centre ──────────────────────────────────────────────────────
export const SECTIONS = ["subscribers", "contacts", "audit", "mande", "notifications"];

/**
 * Everything the bell + sidebar badges need, in one round-trip.
 * Counts are "new since this user last opened that section" where that makes
 * sense (subscribers, security failures); contacts/M&E count unhandled items.
 */
export async function summary(userId, { includeAudit = false } = {}) {
  const { rows } = await query(
    `with seen as (select section, seen_at from user_section_views where user_id = $1)
     select
       (select count(*) from notifications where recipient_id = $1 and not is_read)::int as notifications,
       (select count(*) from contacts where status = 'new')::int as contacts,
       (select count(*) from subscribers where created_at >
          coalesce((select seen_at from seen where section = 'subscribers'), now() - interval '7 days'))::int as subscribers,
       (select count(*) from mande_submissions where status = 'pending')::int as mande,
       case when $2 then (select count(*) from audit_logs where status = 'failure' and created_at >
          coalesce((select seen_at from seen where section = 'audit'), now() - interval '1 day'))::int else 0 end as audit`,
    [userId, includeAudit]
  );
  const { rows: latest } = await query(
    "select * from notifications where recipient_id = $1 order by created_at desc limit 8",
    [userId]
  );
  return { counts: rows[0], latest: toApiList(latest) };
}

export async function markSeen(userId, section) {
  await query(
    `insert into user_section_views (user_id, section, seen_at) values ($1, $2, now())
     on conflict (user_id, section) do update set seen_at = excluded.seen_at`,
    [userId, section]
  );
}

/** Mark read / delete several of the user's own notifications. */
export async function bulk(recipientId, action, ids) {
  const sql =
    action === "delete"
      ? "delete from notifications where recipient_id = $1 and id = any($2)"
      : "update notifications set is_read = true where recipient_id = $1 and id = any($2)";
  const { rowCount } = await query(sql, [recipientId, ids]);
  return rowCount;
}
