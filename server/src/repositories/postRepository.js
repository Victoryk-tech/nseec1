import { query, transaction } from "../config/db.js";
import { toApi, Where, likePattern, toSlug } from "../db/sql.js";

export const POST_TYPES = ["news", "press-release"];
export const POST_STATUSES = ["draft", "published", "archived"];

// Everything except the heavy body/search columns — used for lists and cards.
const CARD_COLUMNS = `p.id, p.type, p.status, p.title, p.slug, p.excerpt, p.summary, p.reading_time,
  p.featured_media_type, p.featured_image_url, p.featured_image_alt, p.featured_video,
  p.author_id, p.hashtags, p.featured, p.breaking, p.trending,
  p.source_id, p.source_name, p.source_domain, p.source_url, p.url_metadata, p.sub_category,
  p.views, p.likes, p.shares, p.published_at, p.created_at, p.updated_at`;

const RELATIONS = `
  case when a.id is null then null else json_build_object(
    '_id', a.id, 'id', a.id, 'name', a.name, 'slug', a.slug, 'role', a.role, 'bio', a.bio, 'imageUrl', a.image_url
  ) end as author_obj,
  case when s.id is null then null else json_build_object(
    '_id', s.id, 'id', s.id, 'name', s.name, 'domain', s.domain, 'website', s.website
  ) end as source_obj,
  coalesce((select json_agg(json_build_object('_id', c.id, 'id', c.id, 'title', c.title, 'slug', c.slug) order by pc.position)
            from post_categories pc join categories c on c.id = pc.category_id where pc.post_id = p.id), '[]'::json) as categories,
  coalesce((select json_agg(json_build_object('_id', t.id, 'id', t.id, 'title', t.title, 'slug', t.slug, 'category', t.scope) order by pt.position)
            from post_tags pt join tags t on t.id = pt.tag_id where pt.post_id = p.id), '[]'::json) as tags`;

const FROM = `from posts p left join authors a on a.id = p.author_id left join news_sources s on s.id = p.source_id`;

/** DB row → API JSON (camelCase, `_id`, nested author/source/categories/tags). */
function shape(row) {
  if (!row) return null;
  const { author_obj, source_obj, search, ...rest } = row;
  const out = toApi(rest);
  out.author = author_obj;
  out.source = source_obj || (out.sourceName ? { name: out.sourceName, domain: out.sourceDomain } : null);
  out.imageUrl = out.featuredImageUrl || out.urlMetadata?.image || null;
  out.featuredImage = out.featuredImageUrl ? { url: out.featuredImageUrl, alt: out.featuredImageAlt || out.title } : null;
  return out;
}

// Published and not scheduled for the future.
const PUBLIC = "p.status = 'published' and p.published_at <= now()";

function publicFilters({ type, category, tag, search, featured, breaking, exclude } = {}) {
  const w = new Where();
  w.add(PUBLIC);
  w.addIf(type, "p.type = ?");
  if (category) w.add("exists (select 1 from post_categories pc join categories c on c.id = pc.category_id where pc.post_id = p.id and c.slug = ?)", category);
  if (tag) w.add("exists (select 1 from post_tags pt join tags t on t.id = pt.tag_id where pt.post_id = p.id and t.slug = ?)", tag);
  if (search) w.add("p.search @@ websearch_to_tsquery('english', ?) or p.title ilike ?", search, likePattern(search));
  if (featured) w.add("p.featured");
  if (breaking) w.add("p.breaking");
  w.addIf(exclude, "p.slug <> ?");
  return w;
}

// ── Public reads ─────────────────────────────────────────────────────────────
export async function listPublic(filter, { limit, skip }) {
  const w = publicFilters(filter);
  const countParams = [...w.params];
  const { rows } = await query(
    `select ${CARD_COLUMNS}, ${RELATIONS} ${FROM} ${w.sql}
     order by p.published_at desc, p.created_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from posts p ${publicFilters(filter).sql}`, countParams);
  return { data: rows.map(shape), total: c[0].n };
}

export async function getPublicBySlug(type, slug) {
  const { rows } = await query(`select p.*, ${RELATIONS} ${FROM} where ${PUBLIC} and p.type = $1 and p.slug = $2`, [type, slug]);
  return shape(rows[0]);
}

/** Up to `limit` other posts of the same type, preferring shared categories. */
export async function related(post, limit = 4) {
  const { rows } = await query(
    `select ${CARD_COLUMNS}, ${RELATIONS},
            (select count(*) from post_categories a1 join post_categories b1 on a1.category_id = b1.category_id
              where a1.post_id = p.id and b1.post_id = $2) as shared
     ${FROM} where ${PUBLIC} and p.type = $1 and p.id <> $2
     order by shared desc, p.published_at desc limit $3`,
    [post.type, post._id, limit]
  );
  return rows.map(({ shared, ...r }) => shape(r));
}

export async function publicSlugs(type) {
  const { rows } = await query(
    `select slug, coalesce(updated_at, published_at) as updated_at from posts p where ${PUBLIC} and p.type = $1
     order by p.published_at desc`,
    [type]
  );
  return rows.map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
}

export async function incrementViews(id) {
  const { rows } = await query(`update posts set views = views + 1 where id = $1 and status = 'published' returning views`, [id]);
  return rows[0]?.views ?? null;
}

// ── Admin reads ──────────────────────────────────────────────────────────────
export async function listAdmin({ type, status, search, category } = {}, { limit, skip }) {
  const w = new Where();
  w.addIf(type, "p.type = ?");
  w.addIf(status, "p.status = ?");
  if (search) w.add("p.title ilike ? or p.excerpt ilike ?", likePattern(search), likePattern(search));
  if (category) w.add("exists (select 1 from post_categories pc where pc.post_id = p.id and pc.category_id = ?)", category);
  const countParams = [...w.params];
  const { rows } = await query(
    `select ${CARD_COLUMNS}, ${RELATIONS} ${FROM} ${w.sql}
     order by p.updated_at desc limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from posts p ${w.sql}`, countParams);
  const { rows: counts } = await query(
    `select type, status, count(*)::int as n from posts group by type, status`
  );
  return { data: rows.map(shape), total: c[0].n, counts };
}

export async function getById(id) {
  const { rows } = await query(`select p.*, ${RELATIONS} ${FROM} where p.id = $1`, [id]);
  return shape(rows[0]);
}

// ── Writes ───────────────────────────────────────────────────────────────────
const COLUMNS = {
  type: "type", status: "status", title: "title", slug: "slug", excerpt: "excerpt", summary: "summary",
  bodyHtml: "body_html", toc: "toc", readingTime: "reading_time",
  featuredMediaType: "featured_media_type", featuredImageUrl: "featured_image_url",
  featuredImageCloudinaryId: "featured_image_cloudinary_id", featuredImageAlt: "featured_image_alt",
  featuredVideo: "featured_video", gallery: "gallery", authorId: "author_id", hashtags: "hashtags",
  featured: "featured", breaking: "breaking", trending: "trending",
  sourceId: "source_id", sourceName: "source_name", sourceDomain: "source_domain", sourceUrl: "source_url",
  urlMetadata: "url_metadata", subCategory: "sub_category",
  views: "views", likes: "likes", shares: "shares",
  seoTitle: "seo_title", seoDescription: "seo_description", seoKeywords: "seo_keywords", ogImageUrl: "og_image_url",
  publishedAt: "published_at", createdBy: "created_by", updatedBy: "updated_by", legacyId: "legacy_id",
  createdAt: "created_at",
};
const JSON_COLUMNS = new Set(["toc", "featured_video", "gallery", "url_metadata"]);

function columnValues(data) {
  const cols = [];
  const params = [];
  for (const [key, col] of Object.entries(COLUMNS)) {
    if (data[key] === undefined) continue;
    cols.push(col);
    params.push(JSON_COLUMNS.has(col) && data[key] !== null ? JSON.stringify(data[key]) : data[key]);
  }
  return { cols, params };
}

/** First free slug for this post type (base, base-2, …). */
export async function availableSlug(db, type, wanted, excludeId = null) {
  const base = toSlug(wanted || "post").slice(0, 120) || "post";
  const { rows } = await db.query(
    `select slug from posts where type = $1 and (slug = $2 or slug like $3) and ($4::text is null or id <> $4)`,
    [type, base, `${base.replace(/[\\%_]/g, (c) => `\\${c}`)}-%`, excludeId]
  );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

async function setRelations(db, postId, { categoryIds, tagIds }) {
  if (categoryIds) {
    await db.query("delete from post_categories where post_id = $1", [postId]);
    if (categoryIds.length) {
      await db.query(
        `insert into post_categories (post_id, category_id, position)
         select $1, c.id, x.ord from unnest($2::text[]) with ordinality as x(cid, ord) join categories c on c.id = x.cid
         on conflict do nothing`,
        [postId, categoryIds]
      );
    }
  }
  if (tagIds) {
    await db.query("delete from post_tags where post_id = $1", [postId]);
    if (tagIds.length) {
      await db.query(
        `insert into post_tags (post_id, tag_id, position)
         select $1, t.id, x.ord from unnest($2::text[]) with ordinality as x(tid, ord) join tags t on t.id = x.tid
         on conflict do nothing`,
        [postId, tagIds]
      );
    }
  }
}

export async function create(data, relations = {}) {
  const id = await transaction(async (db) => {
    const slug = await availableSlug(db, data.type, data.slug || data.title);
    const { cols, params } = columnValues({ ...data, slug });
    const { rows } = await db.query(
      `insert into posts (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning id`,
      params
    );
    await setRelations(db, rows[0].id, relations);
    return rows[0].id;
  });
  return getById(id);
}

export async function update(id, data, relations = {}) {
  const found = await transaction(async (db) => {
    const { rows: existing } = await db.query("select type from posts where id = $1 for update", [id]);
    if (!existing[0]) return false;
    const patch = { ...data };
    if (patch.slug !== undefined) patch.slug = await availableSlug(db, patch.type || existing[0].type, patch.slug, id);
    const { cols, params } = columnValues(patch);
    if (cols.length) {
      params.push(id);
      await db.query(`update posts set ${cols.map((c, i) => `${c} = $${i + 1}`).join(", ")} where id = $${params.length}`, params);
    }
    await setRelations(db, id, relations);
    return true;
  });
  return found ? getById(id) : null;
}

export async function remove(id) {
  const { rows } = await query("delete from posts where id = $1 returning featured_image_cloudinary_id", [id]);
  return rows[0] || null;
}

export async function getByLegacyId(legacyId) {
  const { rows } = await query("select id from posts where legacy_id = $1", [legacyId]);
  return rows[0]?.id || null;
}
