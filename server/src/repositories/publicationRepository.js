import { query } from "../config/db.js";
import { toApi, toApiList, Where, likePattern, insertSql, updateSql, uniqueSlug } from "../db/sql.js";

const UNIQUE_VIOLATION = "23505";

const filters = ({ category, featured, search } = {}) => {
  const w = new Where();
  w.addIf(category, "category = ?");
  if (featured) w.add("featured");
  if (search) {
    const p = likePattern(search);
    w.add("title ilike ? or description ilike ? or author ilike ?", p, p, p);
  }
  return w;
};

export async function list(filter, { limit, skip }) {
  const w = filters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `select * from publications ${w.sql} order by created_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from publications ${filters(filter).sql}`, countParams);
  return { data: toApiList(rows), total: c[0].n };
}

export async function slugs() {
  const { rows } = await query("select slug from publications order by created_at desc");
  return rows.map((r) => r.slug);
}

export async function getBySlug(slug) {
  const { rows } = await query("select * from publications where slug = $1", [String(slug).toLowerCase()]);
  return toApi(rows[0]);
}

export async function getById(id) {
  const { rows } = await query("select * from publications where id = $1", [id]);
  return toApi(rows[0]);
}

export async function incrementViews(id) {
  const { rows } = await query("update publications set views = views + 1 where id = $1 returning views", [id]);
  return rows[0]?.views ?? null;
}

export async function incrementDownloads(id) {
  const { rows } = await query(
    "update publications set download_count = download_count + 1 where id = $1 returning download_count",
    [id]
  );
  return rows[0]?.download_count ?? null;
}

export async function create(data) {
  for (let attempt = 0; ; attempt++) {
    const slug = await uniqueSlug({ query }, "publications", data.title, "publication");
    const stmt = insertSql("publications", { ...data, slug });
    try {
      const { rows } = await query(stmt.text, stmt.params);
      return toApi(rows[0]);
    } catch (err) {
      if (err.code !== UNIQUE_VIOLATION || attempt >= 2) throw err;
    }
  }
}

const UPDATABLE = [
  "title", "description", "category", "author", "yearOfPublication", "monthOfPublication", "pageCount",
  "featured", "tags", "fileUrl", "fileCloudinaryId", "fileSizeBytes", "fileSize", "originalFileSizeBytes",
  "wasCompressed", "fileFormat", "coverImageUrl", "coverImageCloudinaryId",
];

export async function update(id, patch) {
  const stmt = updateSql("publications", id, patch, UPDATABLE);
  if (!stmt) return getById(id);
  const { rows } = await query(stmt.text, stmt.params);
  return toApi(rows[0]);
}

export async function remove(id) {
  const { rowCount } = await query("delete from publications where id = $1", [id]);
  return rowCount > 0;
}

/** { total, byCategory: [{ _id: category, count }] } */
export async function stats() {
  const { rows } = await query(
    `select category as "_id", count(*)::int as count from publications group by category order by count desc`
  );
  return { total: rows.reduce((sum, r) => sum + r.count, 0), byCategory: rows };
}
