import { query } from "../config/db.js";
import { toApi, toApiList, Where, likePattern, uniqueSlug } from "../db/sql.js";

const UNIQUE_VIOLATION = "23505";

const filters = ({ search, featured } = {}) => {
  const w = new Where();
  if (search) w.add("title ilike ? or description ilike ?", likePattern(search), likePattern(search));
  if (featured) w.add("featured");
  return w;
};

export async function list(filter, { limit, skip }) {
  const w = filters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `select * from gallery_albums ${w.sql} order by published_at desc, created_at desc
     limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from gallery_albums ${filters(filter).sql}`, countParams);
  return { data: toApiList(rows), total: c[0].n };
}

export async function slugs() {
  const { rows } = await query("select slug from gallery_albums order by published_at desc");
  return rows.map((r) => r.slug);
}

export async function getBySlug(slug) {
  const { rows } = await query("select * from gallery_albums where slug = $1", [slug]);
  return toApi(rows[0]);
}

export async function getById(id) {
  const { rows } = await query("select * from gallery_albums where id = $1", [id]);
  return toApi(rows[0]);
}

export async function incrementViews(slug) {
  await query("update gallery_albums set views = views + 1 where slug = $1", [slug]);
}

/** images / videos are arrays of plain objects; stored as jsonb. */
export async function create({ title, description, images, videos, hashtags, featured, uploadedBy }) {
  // Retry on the rare race where two albums with the same title claim one slug.
  for (let attempt = 0; ; attempt++) {
    const slug = await uniqueSlug({ query }, "gallery_albums", title, "gallery");
    try {
      const { rows } = await query(
        `insert into gallery_albums (title, slug, description, images, videos, hashtags, featured, uploaded_by)
         values ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $8) returning *`,
        [title, slug, description || "", JSON.stringify(images || []), JSON.stringify(videos || []),
          hashtags || [], !!featured, uploadedBy || null]
      );
      return toApi(rows[0]);
    } catch (err) {
      if (err.code !== UNIQUE_VIOLATION || attempt >= 2) throw err;
    }
  }
}

/** Replace the editable fields of an album (pass the full images/videos arrays). */
export async function update(id, { title, description, hashtags, featured, images, videos }) {
  const { rows } = await query(
    `update gallery_albums set
       title = coalesce($2, title),
       description = coalesce($3, description),
       hashtags = coalesce($4, hashtags),
       featured = coalesce($5, featured),
       images = coalesce($6::jsonb, images),
       videos = coalesce($7::jsonb, videos)
     where id = $1 returning *`,
    [id, title ?? null, description ?? null, hashtags ?? null, featured ?? null,
      images ? JSON.stringify(images) : null, videos ? JSON.stringify(videos) : null]
  );
  return toApi(rows[0]);
}

export async function remove(id) {
  const { rowCount } = await query("delete from gallery_albums where id = $1", [id]);
  return rowCount > 0;
}

export async function stats() {
  const { rows } = await query(`
    select count(*)::int as total_albums,
           coalesce(sum(views), 0)::int as total_views,
           coalesce(sum(jsonb_array_length(images)), 0)::int as total_images
    from gallery_albums`);
  return rows[0];
}
