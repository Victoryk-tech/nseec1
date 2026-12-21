// Server-only data access used by getStaticProps / getStaticPaths / sitemap.
// All content lives in Supabase behind the Express API. Every call is
// time-boxed so a slow backend can never hang a build or an ISR regeneration;
// callers get `{ data, error, notFound }` and decide what to render.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
const TIMEOUT_MS = 10_000;

/** ISR windows (seconds). */
export const REVALIDATE = {
  content: 300, // articles, albums, publications
  listing: 120, // list / archive pages refresh a little faster
  retry: 60, // when the source was unreachable, try again soon
};

/** GET a backend endpoint. A 404 is reported as `notFound` (not an error). */
async function api(path) {
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (res.status === 404) return { data: null, error: null, notFound: true };
    if (!res.ok) return { data: null, error: new Error(`HTTP ${res.status}`) };
    const json = await res.json();
    return { data: json?.data ?? null, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

const qs = (params) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== "") q.set(k, v);
  return q.toString() ? `?${q}` : "";
};

// ── Posts (news + press releases) ────────────────────────────────────────────
export const POST_TYPE_BY_SECTION = { "nssec-news": "news", "press-release": "press-release" };

/** Published slugs for a post type: ["slug", …] */
export async function getPostSlugs(type) {
  const { data } = await api(`/posts/slugs?type=${type}`);
  return (data?.slugs || []).map((s) => s.slug);
}

/** Published slugs with last-modified dates (sitemap). */
export async function getPostSitemapEntries(type) {
  const { data } = await api(`/posts/slugs?type=${type}`);
  return data?.slugs || [];
}

/** `{ data: { post, related } }` */
export const getPost = (type, slug) => api(`/posts/${type}/${encodeURIComponent(slug)}`);

/** Up to 100 published posts (list pages filter/paginate client-side). */
export async function getPosts(params) {
  const res = await api(`/posts${qs({ limit: 100, ...params })}`);
  return { ...res, data: res.data ? res.data.data : null };
}

/** `{ categories, tags }` that have published posts. */
export const getTaxonomy = () => api("/posts/taxonomy");

/** Legacy /media/:slug → which section the post lives in now. */
export async function findPostSection(slug) {
  for (const [section, type] of Object.entries(POST_TYPE_BY_SECTION)) {
    const { data } = await api(`/posts/${type}/${encodeURIComponent(slug)}`);
    if (data?.post) return section;
  }
  return null;
}

// ── Photo gallery ────────────────────────────────────────────────────────────
export async function getGallerySlugs() {
  const { data } = await api("/gallery/slugs");
  return data?.slugs || [];
}
export async function getGalleryAlbum(slug) {
  const res = await api(`/gallery/${encodeURIComponent(slug)}`);
  return { ...res, data: res.data?.album ?? null };
}

// ── Publications ─────────────────────────────────────────────────────────────
export async function getPublicationSlugs() {
  const { data } = await api("/publications/slugs");
  return data?.slugs || [];
}
export async function getPublication(slug) {
  const res = await api(`/publications/${encodeURIComponent(slug)}`);
  return { ...res, data: res.data?.publication ?? null };
}

/**
 * Turn a lookup result into getStaticProps output.
 * - found        → props, revalidate normally
 * - missing      → real 404 (no soft-404s for crawlers)
 * - source error → still render (the page can retry client-side), retry soon
 */
export function toStaticProps({ data, error, notFound }, props) {
  if (data) return { props: { ...props, meta: data }, revalidate: REVALIDATE.content };
  if (!error || notFound) return { notFound: true, revalidate: REVALIDATE.retry };
  return { props: { ...props, meta: null }, revalidate: REVALIDATE.retry };
}
