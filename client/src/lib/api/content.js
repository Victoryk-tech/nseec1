// Public content API (news, press releases, taxonomy, schools) — served by the
// Express backend from Supabase. Usable from the browser and from getStaticProps.
import { useEffect, useState } from "react";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

/** GET `${API_URL}${path}` and return the `data` payload. Throws on HTTP errors. */
export async function apiGet(path, { timeout = 10_000 } = {}) {
  const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(timeout) });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} for ${path}`);
    err.status = res.status;
    throw err;
  }
  return (await res.json()).data;
}

const qs = (params) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== "") q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
};

/** { data: Post[], pagination } */
export const fetchPosts = (params) => apiGet(`/posts${qs(params)}`);
/** { post, related } */
export const fetchPost = (type, slug) => apiGet(`/posts/${type}/${encodeURIComponent(slug)}`);
/** { categories, tags } — only those with published posts */
export const fetchTaxonomy = () => apiGet("/posts/taxonomy");

/**
 * Count one view per browser session and return the live count.
 * Starts from the server-rendered value so there's no flicker.
 */
export function useTrackedViews(post) {
  const [views, setViews] = useState(post?.views || 0);
  useEffect(() => {
    if (!post?._id) return;
    setViews(post.views || 0);
    const key = `nssec_viewed_${post._id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return; // storage blocked (private mode) — skip counting rather than double count
    }
    fetch(`${API_URL}/posts/${post._id}/view`, { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.data?.views !== undefined && setViews(d.data.views))
      .catch(() => {});
  }, [post?._id]);
  return views;
}
