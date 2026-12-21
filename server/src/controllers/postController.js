import * as Posts from "../repositories/postRepository.js";
import * as Taxonomy from "../repositories/taxonomyRepository.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";
import { processBody, excerptFrom, cleanText } from "../utils/richText.js";
import { sendPressReleaseNotifications } from "../emails/services/pressReleaseEmail.js";
import { success, created, error, notFound, badRequest } from "../utils/response.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import logger from "../utils/logger.js";
import { notifyRoles } from "../utils/notificationHelper.js";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const bool = (v) => v === true || v === "true";
const strArray = (v) =>
  v === undefined ? undefined : (Array.isArray(v) ? v : String(v || "").split(","))
    .map((s) => String(s).trim().replace(/^#/, ""))
    .filter(Boolean);
const idArray = (v) => (v === undefined ? undefined : (Array.isArray(v) ? v : [v]).map(String).filter(Boolean));
const date = (v) => {
  if (v === undefined) return undefined;
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};
const domainOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

/**
 * Validate + normalise an editor payload into repository columns.
 * Returns { data, relations } or throws { status: 400 }.
 */
function normalise(body, { existing, user }) {
  const fail = (message) => { throw Object.assign(new Error(message), { status: 400 }); };
  const type = existing?.type || body.type;
  if (!Posts.POST_TYPES.includes(type)) fail("type must be 'news' or 'press-release'");

  const data = { type };
  if (body.title !== undefined) {
    data.title = cleanText(body.title)?.slice(0, 300);
    if (!data.title) fail("Title is required");
  } else if (!existing) fail("Title is required");

  if (body.slug !== undefined) data.slug = body.slug || body.title || existing?.title;
  if (body.status !== undefined) {
    if (!Posts.POST_STATUSES.includes(body.status)) fail("Invalid status");
    data.status = body.status;
  }
  for (const k of ["excerpt", "summary", "seoTitle", "seoDescription", "featuredImageAlt", "subCategory"]) {
    if (body[k] !== undefined) data[k] = cleanText(body[k]) || null;
  }
  for (const k of ["featuredImageUrl", "featuredImageCloudinaryId", "ogImageUrl", "authorId"]) {
    if (body[k] !== undefined) data[k] = body[k] || null;
  }
  if (body.featuredMediaType !== undefined) data.featuredMediaType = body.featuredMediaType || "image";
  if (body.featuredVideo !== undefined) data.featuredVideo = body.featuredVideo?.url ? body.featuredVideo : null;
  if (body.gallery !== undefined) data.gallery = Array.isArray(body.gallery) ? body.gallery : [];
  for (const k of ["featured", "breaking", "trending"]) if (body[k] !== undefined) data[k] = bool(body[k]);
  if (body.hashtags !== undefined) data.hashtags = strArray(body.hashtags);
  if (body.seoKeywords !== undefined) data.seoKeywords = strArray(body.seoKeywords);

  // Rich-text body → sanitized HTML + TOC + reading time
  if (body.bodyHtml !== undefined) {
    const processed = processBody(body.bodyHtml);
    data.bodyHtml = processed.html;
    data.toc = processed.toc;
    data.readingTime = processed.readingTime;
    if (!body.excerpt && !existing?.excerpt && processed.plainText) data.excerpt = excerptFrom(processed.plainText);
  }

  // Press releases point at external coverage.
  if (type === "press-release") {
    if (body.sourceUrl !== undefined) {
      if (body.sourceUrl && !/^https?:\/\//i.test(body.sourceUrl)) fail("Source URL must start with http:// or https://");
      data.sourceUrl = body.sourceUrl || null;
      data.sourceDomain = body.sourceDomain || domainOf(body.sourceUrl);
    }
    if (body.sourceName !== undefined) data.sourceName = cleanText(body.sourceName) || null;
    if (body.urlMetadata !== undefined) data.urlMetadata = body.urlMetadata || null;
    if (!existing && !data.sourceUrl) fail("Source URL is required for a press release");
  }

  // Publishing: stamp the date the first time a post goes live (a future date = scheduled).
  const publishedAt = date(body.publishedAt);
  if (publishedAt !== undefined) data.publishedAt = publishedAt;
  const willBePublished = (data.status || existing?.status) === "published";
  if (willBePublished && !data.publishedAt && !existing?.publishedAt) data.publishedAt = new Date();

  data.updatedBy = user?._id;
  if (!existing) data.createdBy = user?._id;

  return {
    data,
    relations: { categoryIds: idArray(body.categoryIds), tagIds: idArray(body.tagIds) },
  };
}

const sendError = (res, err, fallback) => {
  if (err.status === 400) return badRequest(res, err.message);
  logger.error(`${fallback}:`, err);
  return error(res, fallback);
};

// ── Public ───────────────────────────────────────────────────────────────────
export const listPosts = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total } = await Posts.listPublic(
      {
        type: req.query.type,
        category: req.query.category,
        tag: req.query.tag,
        search: req.query.search?.slice(0, 100),
        featured: req.query.featured === "true",
        breaking: req.query.breaking === "true",
        exclude: req.query.exclude,
      },
      { limit, skip }
    );
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return success(res, "Posts retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    return sendError(res, err, "Failed to load posts");
  }
};

export const getPost = async (req, res) => {
  try {
    const { type, slug } = req.params;
    if (!Posts.POST_TYPES.includes(type)) return notFound(res, "Post not found");
    const post = await Posts.getPublicBySlug(type, slug);
    if (!post) return notFound(res, "Post not found");
    const related = await Posts.related(post, type === "news" ? 4 : 6);
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return success(res, "Post retrieved", { post, related });
  } catch (err) {
    return sendError(res, err, "Failed to load post");
  }
};

export const getSlugs = async (req, res) => {
  try {
    if (!Posts.POST_TYPES.includes(req.query.type)) return badRequest(res, "type is required");
    return success(res, "Slugs retrieved", { slugs: await Posts.publicSlugs(req.query.type) });
  } catch (err) {
    return sendError(res, err, "Failed to load slugs");
  }
};

export const trackView = async (req, res) => {
  try {
    const views = await Posts.incrementViews(req.params.id);
    if (views === null) return notFound(res, "Post not found");
    return success(res, "View tracked", { views });
  } catch (err) {
    return sendError(res, err, "Failed to track view");
  }
};

export const getPublicTaxonomy = async (_req, res) => {
  try {
    res.set("Cache-Control", "public, max-age=300");
    return success(res, "Taxonomy retrieved", await Taxonomy.publicTaxonomy());
  } catch (err) {
    return sendError(res, err, "Failed to load categories");
  }
};

// ── Admin ────────────────────────────────────────────────────────────────────
export const adminListPosts = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total, counts } = await Posts.listAdmin(
      { type: req.query.type, status: req.query.status, search: req.query.search, category: req.query.category },
      { limit, skip }
    );
    return success(res, "Posts retrieved", { ...paginatedResponse(data, total, page, limit), counts });
  } catch (err) {
    return sendError(res, err, "Failed to load posts");
  }
};

export const adminGetPost = async (req, res) => {
  try {
    const post = await Posts.getById(req.params.id);
    if (!post) return notFound(res, "Post not found");
    return success(res, "Post retrieved", { post });
  } catch (err) {
    return sendError(res, err, "Failed to load post");
  }
};

/** Tell other admins when something goes live. */
function announcePublished(req, post, wasPublished) {
  if (post.status !== "published" || wasPublished) return;
  const kind = post.type === "news" ? "News article" : "Press release";
  notifyRoles(["superAdmin", "admin"], {
    type: "POST_PUBLISHED",
    title: `${kind} published`,
    message: `${req.user.name} published “${post.title}”`,
    link: `/dashboard/${post.type === "news" ? "nssec-news" : "press-release"}/${post._id}`,
    actorId: req.user._id, actorName: req.user.name, actorRole: req.user.role,
    resource: "post", resourceId: String(post._id),
  }, req.user._id).catch(() => {});
}

async function notifyIfRequested(req, post, wasPublished) {
  if (!bool(req.body.notifySubscribers)) return;
  if (post.type !== "press-release" || post.status !== "published" || wasPublished) return;
  sendPressReleaseNotifications(post).catch((err) => logger.error("Press release notification failed:", err));
}

export const createPost = async (req, res) => {
  try {
    const { data, relations } = normalise(req.body, { user: req.user });
    if (data.type === "press-release" && data.sourceDomain && !req.body.sourceId) {
      data.sourceId = await Taxonomy.upsertSourceByDomain({ name: data.sourceName, domain: data.sourceDomain });
    }
    const post = await Posts.create(data, relations);
    await notifyIfRequested(req, post, false);
    announcePublished(req, post, false);
    return created(res, post.status === "published" ? "Post published" : "Draft saved", { post });
  } catch (err) {
    return sendError(res, err, "Failed to create post");
  }
};

export const updatePost = async (req, res) => {
  try {
    const existing = await Posts.getById(req.params.id);
    if (!existing) return notFound(res, "Post not found");
    const { data, relations } = normalise(req.body, { existing, user: req.user });
    if (existing.type === "press-release" && data.sourceDomain && req.body.sourceUrl !== undefined) {
      data.sourceId = await Taxonomy.upsertSourceByDomain({ name: data.sourceName, domain: data.sourceDomain });
    }
    const post = await Posts.update(existing._id, data, relations);
    await notifyIfRequested(req, post, existing.status === "published");
    announcePublished(req, post, existing.status === "published");
    return success(res, "Post saved", { post });
  } catch (err) {
    return sendError(res, err, "Failed to save post");
  }
};

export const deletePost = async (req, res) => {
  try {
    const removed = await Posts.remove(req.params.id);
    if (!removed) return notFound(res, "Post not found");
    if (removed.featured_image_cloudinary_id) {
      deleteFromCloudinary(removed.featured_image_cloudinary_id, "image").catch(() => {});
    }
    return success(res, "Post deleted");
  } catch (err) {
    return sendError(res, err, "Failed to delete post");
  }
};

/** Editor image upload (featured image or inline body image) → Cloudinary. */
export const uploadPostImage = async (req, res) => {
  try {
    if (!req.file) return badRequest(res, "No image uploaded");
    if (req.file.size > MAX_IMAGE_BYTES) return badRequest(res, "Image must be 10 MB or smaller");
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: "nssec/posts",
      resource_type: "image",
      quality: "auto:good",
      fetch_format: "auto",
    });
    return created(res, "Image uploaded", {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
    });
  } catch (err) {
    return sendError(res, err, "Image upload failed");
  }
};

// ── Taxonomy admin ───────────────────────────────────────────────────────────
const kindOf = (req) => (Taxonomy.TAXONOMY_KINDS.includes(req.params.kind) ? req.params.kind : null);

export const adminTaxonomy = async (_req, res) => {
  try {
    return success(res, "Taxonomy retrieved", await Taxonomy.all());
  } catch (err) {
    return sendError(res, err, "Failed to load taxonomy");
  }
};

export const createTaxonomyItem = async (req, res) => {
  const kind = kindOf(req);
  if (!kind) return notFound(res, "Unknown taxonomy");
  try {
    return created(res, "Created", { item: await Taxonomy.create(kind, req.body) });
  } catch (err) {
    return sendError(res, err, "Failed to create");
  }
};

export const updateTaxonomyItem = async (req, res) => {
  const kind = kindOf(req);
  if (!kind) return notFound(res, "Unknown taxonomy");
  try {
    const item = await Taxonomy.update(kind, req.params.id, req.body);
    if (!item) return notFound(res, "Not found");
    return success(res, "Saved", { item });
  } catch (err) {
    return sendError(res, err, "Failed to save");
  }
};

export const deleteTaxonomyItem = async (req, res) => {
  const kind = kindOf(req);
  if (!kind) return notFound(res, "Unknown taxonomy");
  try {
    const item = await Taxonomy.remove(kind, req.params.id);
    if (!item) return notFound(res, "Not found");
    if (kind === "authors" && item.imageCloudinaryId) deleteFromCloudinary(item.imageCloudinaryId, "image").catch(() => {});
    return success(res, "Deleted");
  } catch (err) {
    return sendError(res, err, "Failed to delete");
  }
};
