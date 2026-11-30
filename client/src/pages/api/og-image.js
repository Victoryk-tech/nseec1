import { rejectMethod, firstQueryValue } from "@/lib/server/apiHelpers";

const cache = new Map();
const CACHE_TTL = 1000 * 60 * 60 * 6; // 6 hours

function extractOgImage(html) {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
    /<meta[^>]+name=["']twitter:image:src["'][^>]+content=["']([^"']+)["']/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return m[1].replace(/&amp;/g, "&");
  }
  return null;
}

// GET /api/og-image?url=... — the og:image of an external article (cached 6h).
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["GET"])) return;
  const url = firstQueryValue(req.query.url);
  if (!url) return res.status(400).json({ imageUrl: null });

  const now = Date.now();
  const cached = cache.get(url);
  if (cached && now - cached.ts < CACHE_TTL) {
    return res.status(200).json({ imageUrl: cached.imageUrl, cached: true });
  }

  try {
    const upstream = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; NSSSECBot/1.0)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) throw new Error(`HTTP ${upstream.status}`);
    const imageUrl = extractOgImage(await upstream.text());
    cache.set(url, { imageUrl, ts: now });
    return res.status(200).json({ imageUrl });
  } catch {
    cache.set(url, { imageUrl: null, ts: now });
    return res.status(200).json({ imageUrl: null });
  }
}
