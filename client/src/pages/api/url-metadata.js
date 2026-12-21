import { getUrlMetadata } from "@/lib/server/getUrlMetadata";
import { rejectMethod, firstQueryValue } from "@/lib/server/apiHelpers";

// In-memory cache: url → { data, ts }
const cache = new Map();
const CACHE_TTL = 1000 * 60 * 60 * 6; // 6 hours

// GET    /api/url-metadata?url=...  — preview metadata for a link (cached 6h)
// DELETE /api/url-metadata?url=...  — bust the cache (called by the dashboard after save)
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["GET", "DELETE"])) return;
  const url = firstQueryValue(req.query.url);

  if (req.method === "DELETE") {
    if (url) cache.delete(url);
    return res.status(200).json({ ok: true });
  }

  if (!url) return res.status(400).json({ error: "url param required" });

  const now = Date.now();
  const hit = cache.get(url);
  if (hit && now - hit.ts < CACHE_TTL) {
    return res.status(200).json({ ...hit.data, cached: true });
  }

  if (url.length > 2048) return res.status(400).json({ error: "URL too long" });

  const data = await getUrlMetadata(url);
  // Bounded cache: drop the oldest entry once full so it can't grow forever.
  if (cache.size >= 500) cache.delete(cache.keys().next().value);
  cache.set(url, { data, ts: now });
  res.setHeader("Cache-Control", "private, max-age=3600");
  return res.status(200).json(data);
}
