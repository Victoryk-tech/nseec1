import * as Gallery from "../repositories/galleryRepository.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";
import { success, created, error, notFound, badRequest } from "../utils/response.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import logger from "../utils/logger.js";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;  // 10 MB per image
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB per video

const parseArray = (val) => {
  if (val === undefined || val === null || val === "") return [];
  return Array.isArray(val) ? val : [val];
};
const parseHashtags = (val) => parseArray(val).map((h) => String(h).trim().replace(/^#/, "")).filter(Boolean);

function checkSizes(imageFiles, videoFiles) {
  for (const f of imageFiles) {
    if (f.size > MAX_IMAGE_BYTES) return `Image "${f.originalname}" exceeds 10 MB`;
  }
  for (const f of videoFiles) {
    if (f.size > MAX_VIDEO_BYTES) return `Video "${f.originalname}" exceeds 100 MB`;
  }
  return null;
}

/** Upload images + videos to Cloudinary in parallel; returns the JSON stored on the album. */
async function uploadMedia(req, imageFiles, videoFiles, startOrder = 0) {
  const imageCaptions = parseArray(req.body.imageCaptions);
  const imageAltTexts = parseArray(req.body.imageAltTexts);
  const videoCaptions = parseArray(req.body.videoCaptions);

  const [images, videos] = await Promise.all([
    Promise.all(
      imageFiles.map((f, i) =>
        uploadToCloudinary(f.buffer, {
          folder: "nssec/gallery",
          resource_type: "image",
          quality: "auto:good",
          fetch_format: "auto",
        }).then((r) => ({
          imageUrl: r.secure_url,
          cloudinaryId: r.public_id,
          caption: imageCaptions[i] || "",
          altText: imageAltTexts[i] || "",
          order: startOrder + i,
        }))
      )
    ),
    Promise.all(
      videoFiles.map((f, i) =>
        uploadToCloudinary(f.buffer, { folder: "nssec/gallery", resource_type: "video" }).then((r) => ({
          videoUrl: r.secure_url,
          cloudinaryId: r.public_id,
          caption: videoCaptions[i] || "",
        }))
      )
    ),
  ]);
  return { images, videos };
}

// ── Public ──────────────────────────────────────────────────────────────────

export const getAlbums = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total } = await Gallery.list(
      { search: req.query.search, featured: req.query.featured === "true" },
      { limit, skip }
    );
    return success(res, "Albums retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    logger.error("Get albums error:", err);
    return error(res);
  }
};

export const getAlbumSlugs = async (_req, res) => {
  try {
    return success(res, "Slugs retrieved", { slugs: await Gallery.slugs() });
  } catch (err) {
    return error(res);
  }
};

export const getAlbum = async (req, res) => {
  try {
    const album = await Gallery.getBySlug(req.params.slug);
    if (!album) return notFound(res, "Album not found");
    return success(res, "Album retrieved", { album });
  } catch (err) {
    logger.error("Get album error:", err);
    return error(res);
  }
};

export const trackView = async (req, res) => {
  try {
    await Gallery.incrementViews(req.params.slug);
    return success(res, "View tracked");
  } catch (err) {
    return error(res);
  }
};

// ── Admin ────────────────────────────────────────────────────────────────────

export const createAlbum = async (req, res) => {
  try {
    const { title, description, hashtags, featured } = req.body;
    if (!title?.trim()) return badRequest(res, "Title is required");

    const imageFiles = req.files?.images || [];
    const videoFiles = req.files?.videos || [];
    if (imageFiles.length === 0 && videoFiles.length === 0) {
      return badRequest(res, "Upload at least one image or video");
    }
    const sizeError = checkSizes(imageFiles, videoFiles);
    if (sizeError) return badRequest(res, sizeError);

    const { images, videos } = await uploadMedia(req, imageFiles, videoFiles);

    const album = await Gallery.create({
      title: title.trim(),
      description: description?.trim() || "",
      images,
      videos,
      hashtags: parseHashtags(hashtags),
      featured: featured === "true" || featured === true,
      uploadedBy: req.user?._id,
    });

    return created(res, "Album created", { album });
  } catch (err) {
    logger.error("Create album error:", err);
    return error(res, err.message);
  }
};

export const updateAlbum = async (req, res) => {
  try {
    const album = await Gallery.getById(req.params.id);
    if (!album) return notFound(res, "Album not found");

    const { title, description, hashtags, featured } = req.body;
    const imageFiles = req.files?.images || [];
    const videoFiles = req.files?.videos || [];
    const sizeError = checkSizes(imageFiles, videoFiles);
    if (sizeError) return badRequest(res, sizeError);

    const uploaded = await uploadMedia(req, imageFiles, videoFiles, album.images.length);

    const updated = await Gallery.update(album._id, {
      title: title?.trim() || undefined,
      description: description !== undefined ? String(description).trim() : undefined,
      hashtags: hashtags !== undefined ? parseHashtags(hashtags) : undefined,
      featured: featured !== undefined ? featured === "true" || featured === true : undefined,
      images: uploaded.images.length ? [...album.images, ...uploaded.images] : undefined,
      videos: uploaded.videos.length ? [...album.videos, ...uploaded.videos] : undefined,
    });

    return success(res, "Album updated", { album: updated });
  } catch (err) {
    logger.error("Update album error:", err);
    return error(res, err.message);
  }
};

export const deleteAlbum = async (req, res) => {
  try {
    const album = await Gallery.getById(req.params.id);
    if (!album) return notFound(res, "Album not found");

    // Delete all Cloudinary assets
    await Promise.allSettled([
      ...album.images.map((img) => deleteFromCloudinary(img.cloudinaryId, "image")),
      ...album.videos.map((vid) => deleteFromCloudinary(vid.cloudinaryId, "video")),
    ]);
    await Gallery.remove(album._id);

    return success(res, "Album deleted");
  } catch (err) {
    logger.error("Delete album error:", err);
    return error(res);
  }
};

export const removeImage = async (req, res) => {
  try {
    const { id } = req.params;
    const cloudinaryId = decodeURIComponent(req.params.cloudinaryId);
    const album = await Gallery.getById(id);
    if (!album) return notFound(res, "Album not found");

    await deleteFromCloudinary(cloudinaryId, "image").catch(() => {});
    const updated = await Gallery.update(album._id, {
      images: album.images.filter((img) => img.cloudinaryId !== cloudinaryId),
    });

    return success(res, "Image removed", { album: updated });
  } catch (err) {
    return error(res);
  }
};

export const getGalleryStats = async (_req, res) => {
  try {
    const s = await Gallery.stats();
    return success(res, "Stats retrieved", {
      totalAlbums: s.total_albums,
      totalViews: s.total_views,
      totalImages: s.total_images,
    });
  } catch (err) {
    return error(res);
  }
};
