import { query } from "../config/db.js";
import { toApi, toSlug } from "../db/sql.js";

const UNIQUE_VIOLATION = "23505";

/**
 * Categories, tags, authors and news sources share one shape of CRUD.
 * `fields` maps API keys → columns; `usage` counts posts referencing the row.
 */
const KINDS = {
  categories: {
    table: "categories",
    fields: { title: "title", slug: "slug", description: "description" },
    label: "title",
    usage: "(select count(*) from post_categories pc join posts p on p.id = pc.post_id where pc.category_id = x.id and p.status = 'published')",
  },
  tags: {
    table: "tags",
    fields: { title: "title", slug: "slug", description: "description", category: "scope" },
    label: "title",
    usage: "(select count(*) from post_tags pt join posts p on p.id = pt.post_id where pt.tag_id = x.id and p.status = 'published')",
  },
  authors: {
    table: "authors",
    fields: { name: "name", slug: "slug", role: "role", bio: "bio", imageUrl: "image_url", imageCloudinaryId: "image_cloudinary_id" },
    label: "name",
    usage: "(select count(*) from posts p where p.author_id = x.id)",
  },
  sources: {
    table: "news_sources",
    fields: { name: "name", domain: "domain", website: "website" },
    label: "name",
    usage: "(select count(*) from posts p where p.source_id = x.id)",
  },
};

export const TAXONOMY_KINDS = Object.keys(KINDS);

function shape(row) {
  const out = toApi(row, { omit: ["legacy_id"] });
  if ("scope" in out) {
    out.category = out.scope;
    delete out.scope;
  }
  return out;
}

const clean = (v) => (v === undefined ? undefined : v === null ? null : String(v).trim() || null);

export async function list(kind) {
  const k = KINDS[kind];
  const { rows } = await query(
    `select x.*, ${k.usage}::int as post_count from ${k.table} x order by lower(x.${k.label})`
  );
  return rows.map(shape);
}

/** Everything the post editor needs in one request. */
export async function all() {
  const [categories, tags, authors, sources] = await Promise.all(TAXONOMY_KINDS.map((k) => list(k)));
  return { categories, tags, authors, sources };
}

function values(kind, data) {
  const k = KINDS[kind];
  const out = {};
  for (const [key, col] of Object.entries(k.fields)) {
    if (data[key] !== undefined) out[col] = clean(data[key]);
  }
  if (out.domain) out.domain = out.domain.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "").toLowerCase();
  return out;
}

async function freeSlug(table, wanted, excludeId = null) {
  const base = toSlug(wanted) || "item";
  const { rows } = await query(
    `select slug from ${table} where (slug = $1 or slug like $2) and ($3::text is null or id <> $3)`,
    [base, `${base}-%`, excludeId]
  );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

export async function create(kind, data) {
  const k = KINDS[kind];
  const vals = values(kind, data);
  if (!vals[k.label]) throw Object.assign(new Error(`${k.label} is required`), { status: 400 });
  if ("slug" in k.fields) vals.slug = await freeSlug(k.table, vals.slug || vals[k.label]);
  const cols = Object.keys(vals);
  try {
    const { rows } = await query(
      `insert into ${k.table} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning *`,
      Object.values(vals)
    );
    return shape({ ...rows[0], post_count: 0 });
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) throw Object.assign(new Error("An item with that name already exists"), { status: 400 });
    throw err;
  }
}

export async function update(kind, id, data) {
  const k = KINDS[kind];
  const vals = values(kind, data);
  if ("slug" in vals) vals.slug = await freeSlug(k.table, vals.slug || data[k.label] || "item", id);
  const cols = Object.keys(vals);
  if (!cols.length) return get(kind, id);
  const params = [...Object.values(vals), id];
  try {
    const { rowCount } = await query(
      `update ${k.table} set ${cols.map((c, i) => `${c} = $${i + 1}`).join(", ")} where id = $${params.length}`,
      params
    );
    return rowCount ? get(kind, id) : null;
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) throw Object.assign(new Error("An item with that name already exists"), { status: 400 });
    throw err;
  }
}

export async function get(kind, id) {
  const k = KINDS[kind];
  const { rows } = await query(`select x.*, ${k.usage}::int as post_count from ${k.table} x where x.id = $1`, [id]);
  return rows[0] ? shape(rows[0]) : null;
}

export async function remove(kind, id) {
  const { rows } = await query(`delete from ${KINDS[kind].table} where id = $1 returning *`, [id]);
  return rows[0] ? shape(rows[0]) : null;
}

/** Find a news source by domain, creating it if new (used when saving press releases). */
export async function upsertSourceByDomain({ name, domain, website }) {
  const d = String(domain || "").replace(/^www\./i, "").toLowerCase();
  if (!d) return null;
  const { rows } = await query("select id from news_sources where lower(domain) = $1", [d]);
  if (rows[0]) return rows[0].id;
  const created = await create("sources", { name: name || d, domain: d, website: website || `https://${d}` });
  return created._id;
}

/** Public: categories and tags with at least one published post. */
export async function publicTaxonomy() {
  const [categories, tags] = await Promise.all([list("categories"), list("tags")]);
  return {
    categories: categories.filter((c) => c.postCount > 0),
    tags: tags.filter((t) => t.postCount > 0),
  };
}
