// Server-only data access used by getStaticProps / getStaticPaths / sitemap.
// Every call is time-boxed so a slow backend or CMS can never hang a build or
// an ISR regeneration; callers get `{ data, error }` and decide what to render.
import { groq } from "next-sanity";
import { sanityClient } from "@/lib/sanity/client";
import { SLUG_LIST_QUERY as NEWS_SLUGS_QUERY, META_QUERY as NEWS_META_QUERY } from "@/store/nssecNewsStore";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const TIMEOUT_MS = 10_000;

/** ISR windows (seconds). */
export const REVALIDATE = {
  content: 300, // articles, albums, publications
  retry: 60, // when the source was unreachable, try again soon
};

function withTimeout(promise, ms = TIMEOUT_MS) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

async function sanity(query, params) {
  try {
    return { data: await withTimeout(sanityClient.fetch(query, params)), error: null };
  } catch (error) {
    return { data: null, error };
  }
}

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

// ── NSSEC News (Sanity) ──────────────────────────────────────────────────────
export async function getNewsSlugs() {
  const { data } = await sanity(NEWS_SLUGS_QUERY);
  return (data || []).map((d) => d.slug).filter(Boolean);
}
export const getNewsMeta = (slug) => sanity(NEWS_META_QUERY, { slug });

// ── Press releases (Sanity) ──────────────────────────────────────────────────
const PRESS_SLUGS_QUERY = groq`*[_type == "mediaPost" && mainCategory == "press-release" && defined(slug.current)]{ "slug": slug.current }`;
const PRESS_META_QUERY = groq`*[_type == "mediaPost" && mainCategory == "press-release" && slug.current == $slug][0]{
  title, description, summary,
  sourceUrl, sourceName, sourceDomain,
  "source": source->{ name, domain },
  publishedAt, _createdAt, hashtags,
  "categories": categories[]->{title},
  "tags": tags[]->{title}
}`;
export async function getPressReleaseSlugs() {
  const { data } = await sanity(PRESS_SLUGS_QUERY);
  return (data || []).map((d) => d.slug).filter(Boolean);
}
export const getPressReleaseMeta = (slug) => sanity(PRESS_META_QUERY, { slug });

// ── Legacy /media/:slug lookup (Sanity) ──────────────────────────────────────
const LEGACY_POST_QUERY = groq`*[_type == "mediaPost" && slug.current == $slug][0]{ mainCategory, "slug": slug.current }`;
export const getLegacyMediaPost = (slug) => sanity(LEGACY_POST_QUERY, { slug });

// ── Photo gallery (backend API) ──────────────────────────────────────────────
export async function getGallerySlugs() {
  const { data } = await api("/gallery/slugs");
  return data?.slugs || [];
}
export async function getGalleryAlbum(slug) {
  const res = await api(`/gallery/${encodeURIComponent(slug)}`);
  return { ...res, data: res.data?.album ?? null };
}

// ── Publications (backend API) ───────────────────────────────────────────────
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
 * - source error → still render (the page fetches client-side), retry soon
 */
export function toStaticProps({ data, error, notFound }, props) {
  if (data) return { props: { ...props, meta: data }, revalidate: REVALIDATE.content };
  if (!error || notFound) return { notFound: true, revalidate: REVALIDATE.retry };
  return { props: { ...props, meta: null }, revalidate: REVALIDATE.retry };
}

/** Strip `undefined` (not JSON-serialisable in getStaticProps). */
export const serializable = (obj) => JSON.parse(JSON.stringify(obj ?? null));
