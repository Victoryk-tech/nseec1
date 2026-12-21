// Dashboard calls for posts, taxonomy and schools (authenticated via dashApi).
import dashApi from "@/lib/api/dashApi";

const unwrap = (res) => res.data?.data;
const message = (err, fallback) => err?.response?.data?.message || err?.message || fallback;

async function call(promise, fallback) {
  try {
    return unwrap(await promise);
  } catch (err) {
    throw new Error(message(err, fallback));
  }
}

// ── Posts ────────────────────────────────────────────────────────────────────
export const listPosts = (params) => call(dashApi.get("/posts/admin/posts", { params }), "Couldn't load posts");
export const getPost = (id) => call(dashApi.get(`/posts/admin/posts/${id}`), "Couldn't load the post").then((d) => d.post);
export const createPost = (body) => call(dashApi.post("/posts/admin/posts", body), "Couldn't save the post").then((d) => d.post);
export const updatePost = (id, body) => call(dashApi.patch(`/posts/admin/posts/${id}`, body), "Couldn't save the post").then((d) => d.post);
export const deletePost = (id) => call(dashApi.delete(`/posts/admin/posts/${id}`), "Couldn't delete the post");

/** Upload an image to Cloudinary through the API → { url, publicId }. */
export async function uploadPostImage(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error("Image must be 10 MB or smaller");
  const fd = new FormData();
  fd.append("image", file);
  return call(dashApi.post("/posts/admin/upload-image", fd, { headers: { "Content-Type": "multipart/form-data" } }), "Image upload failed");
}

/** Preview details (title, description, image, site name) for a press-release source link. */
export async function fetchLinkPreview(url) {
  const res = await fetch(`/api/url-metadata?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error("Couldn't read that link");
  return res.json();
}

// ── Taxonomy (categories, tags, authors, sources) ────────────────────────────
export const getTaxonomy = () => call(dashApi.get("/posts/admin/taxonomy"), "Couldn't load categories and tags");
export const createTaxonomyItem = (kind, body) =>
  call(dashApi.post(`/posts/admin/taxonomy/${kind}`, body), "Couldn't create").then((d) => d.item);
export const updateTaxonomyItem = (kind, id, body) =>
  call(dashApi.patch(`/posts/admin/taxonomy/${kind}/${id}`, body), "Couldn't save").then((d) => d.item);
export const deleteTaxonomyItem = (kind, id) => call(dashApi.delete(`/posts/admin/taxonomy/${kind}/${id}`), "Couldn't delete");

// ── Schools ──────────────────────────────────────────────────────────────────
export const listSchools = (params) => call(dashApi.get("/schools/admin", { params }), "Couldn't load schools");
export const createSchool = (body) => call(dashApi.post("/schools/admin", body), "Couldn't add school").then((d) => d.school);
export const updateSchool = (id, body) => call(dashApi.patch(`/schools/admin/${id}`, body), "Couldn't save school").then((d) => d.school);
export const deleteSchool = (id) => call(dashApi.delete(`/schools/admin/${id}`), "Couldn't delete school");
export const importSchools = (schools) => call(dashApi.post("/schools/admin/import", { schools }), "Import failed");
