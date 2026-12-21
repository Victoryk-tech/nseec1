import { query, transaction } from "../config/db.js";
import { toApi, toApiList, Where, likePattern, toSlug } from "../db/sql.js";

const FIELDS = ["name", "state", "lga", "type", "ownership", "status", "address", "phone", "email"];
const clean = (v) => (v === undefined ? undefined : v === null ? null : String(v).trim() || null);

const filters = ({ state, search, ownership, status } = {}) => {
  const w = new Where();
  w.addIf(state, "state = ?");
  w.addIf(ownership, "ownership = ?");
  w.addIf(status, "status = ?");
  if (search) w.add("name ilike ? or lga ilike ?", likePattern(search), likePattern(search));
  return w;
};

export async function list(filter, { limit, skip }) {
  const w = filters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `select * from schools ${w.sql} order by state, name limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from schools ${filters(filter).sql}`, countParams);
  return { data: toApiList(rows), total: c[0].n };
}

/** States that have at least one active school, with counts. */
export async function states() {
  const { rows } = await query(
    "select state, count(*)::int as count from schools where status = 'active' group by state order by state"
  );
  return rows;
}

export async function getById(id) {
  const { rows } = await query("select * from schools where id = $1", [id]);
  return toApi(rows[0]);
}

async function slugFor(db, name, state, excludeId = null) {
  const base = toSlug(`${name} ${state}`) || "school";
  const { rows } = await db.query("select slug from schools where (slug = $1 or slug like $2) and ($3::text is null or id <> $3)", [
    base, `${base}-%`, excludeId,
  ]);
  const taken = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

function values(data) {
  const out = {};
  for (const f of FIELDS) if (data[f] !== undefined) out[f] = clean(data[f]);
  if (out.email) out.email = out.email.toLowerCase();
  return out;
}

export async function create(data, db = { query }) {
  const vals = values(data);
  if (!vals.name || !vals.state) throw Object.assign(new Error("School name and state are required"), { status: 400 });
  vals.slug = await slugFor(db, vals.name, vals.state);
  const cols = Object.keys(vals);
  const { rows } = await db.query(
    `insert into schools (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning *`,
    Object.values(vals)
  );
  return toApi(rows[0]);
}

export async function update(id, data) {
  const vals = values(data);
  if (vals.name || vals.state) {
    const current = await getById(id);
    if (!current) return null;
    vals.slug = await slugFor({ query }, vals.name || current.name, vals.state || current.state, id);
  }
  const cols = Object.keys(vals);
  if (!cols.length) return getById(id);
  const params = [...Object.values(vals), id];
  const { rows } = await query(
    `update schools set ${cols.map((c, i) => `${c} = $${i + 1}`).join(", ")} where id = $${params.length} returning *`,
    params
  );
  return toApi(rows[0]);
}

export async function remove(id) {
  const { rowCount } = await query("delete from schools where id = $1", [id]);
  return rowCount > 0;
}

/** Bulk add (CSV import). Rows missing name/state are reported, not fatal. */
export async function bulkCreate(rows) {
  return transaction(async (db) => {
    let created = 0;
    const errors = [];
    for (const [i, row] of rows.entries()) {
      try {
        await create(row, db);
        created++;
      } catch (err) {
        errors.push({ row: i + 2, message: err.message }); // +2: header row + 1-based
        if (!err.status) throw err;
      }
    }
    return { created, errors };
  });
}
