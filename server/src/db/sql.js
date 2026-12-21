// Small SQL helpers shared by the repositories.
// Rows come back snake_case; the API keeps the camelCase + `_id` JSON shape the
// dashboard was built against (from the MongoDB days), so no client changes.

export const snakeToCamel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
export const camelToSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Convert a DB row into API JSON: camelCase keys, `_id` (+ `id`) for the primary key. */
export function toApi(row, { omit = [] } = {}) {
  if (!row) return null;
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    if (omit.includes(key) || key === "search") continue;
    if (key === "id") {
      out._id = value;
      out.id = value;
      continue;
    }
    out[snakeToCamel(key)] = value;
  }
  return out;
}

export const toApiList = (rows, opts) => rows.map((r) => toApi(r, opts));

/** Escape a user search term for ILIKE '%term%'. */
export const likePattern = (term) => `%${String(term).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * Collects WHERE conditions with positional parameters.
 *   const w = new Where(); w.add("status = ?", status); w.sql → "where status = $1"
 */
export class Where {
  constructor() {
    this.parts = [];
    this.params = [];
  }

  /** Add a condition; each `?` is replaced by the next positional parameter. */
  add(condition, ...values) {
    let i = 0;
    const text = condition.replace(/\?/g, () => {
      this.params.push(values[i++]);
      return `$${this.params.length}`;
    });
    this.parts.push(`(${text})`);
    return this;
  }

  /** Add the condition only when `value` is not undefined/null/''. */
  addIf(value, condition, ...values) {
    if (value === undefined || value === null || value === "") return this;
    return this.add(condition, ...(values.length ? values : [value]));
  }

  get sql() {
    return this.parts.length ? `where ${this.parts.join(" and ")}` : "";
  }

  /** Next placeholder index (for LIMIT/OFFSET appended after the filters). */
  next(value) {
    this.params.push(value);
    return `$${this.params.length}`;
  }
}

/**
 * Build "insert into t (cols) values (...) returning *" from a camelCase object.
 * Keys whose value is `undefined` are skipped so column defaults apply.
 */
export function insertSql(table, data) {
  const entries = Object.entries(data).filter(([, v]) => v !== undefined);
  const cols = entries.map(([k]) => camelToSnake(k));
  const params = entries.map(([, v]) => v);
  const placeholders = params.map((_, i) => `$${i + 1}`);
  return {
    text: `insert into ${table} (${cols.join(", ")}) values (${placeholders.join(", ")}) returning *`,
    params,
  };
}

/**
 * Build "update t set ... where id = $n returning *" from a camelCase patch,
 * keeping only `allowed` keys. Returns null when there is nothing to update.
 */
export function updateSql(table, id, patch, allowed) {
  const entries = Object.entries(patch).filter(([k, v]) => allowed.includes(k) && v !== undefined);
  if (!entries.length) return null;
  const params = entries.map(([, v]) => v);
  const sets = entries.map(([k], i) => `${camelToSnake(k)} = $${i + 1}`);
  params.push(id);
  return {
    text: `update ${table} set ${sets.join(", ")} where id = $${params.length} returning *`,
    params,
  };
}

/** Normalise a "tags"-style input (array, comma string, or single value) to a string array. */
export function toStringArray(val, { split = false } = {}) {
  if (val === undefined || val === null || val === "") return [];
  const arr = Array.isArray(val) ? val : split ? String(val).split(",") : [val];
  return arr.map((v) => String(v).trim()).filter(Boolean);
}

/** URL-safe slug, same rules as the old Mongoose hooks. */
export const toSlug = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

/** First free slug in `table` for `title` (base, base-2, base-3 …). */
export async function uniqueSlug(db, table, title, fallback) {
  const base = toSlug(title || fallback) || fallback;
  const { rows } = await db.query(
    `select slug from ${table} where slug = $1 or slug like $2`,
    [base, `${base.replace(/[\\%_]/g, (c) => `\\${c}`)}-%`]
  );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
