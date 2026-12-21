import { SITE, SITE_URL } from "@/lib/seo/config";
import { getPosts } from "@/lib/server/content";

// RSS 2.0 feed of the latest NSSEC news and press releases.
// Lets Google, news aggregators and readers discover new posts quickly.

const escapeXml = (s) =>
  String(s ?? "").replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

const SECTION = { news: "nssec-news", "press-release": "press-release" };

export async function getServerSideProps({ res }) {
  const [news, press] = await Promise.all([
    getPosts({ type: "news", limit: 30 }).then((r) => r.data || []),
    getPosts({ type: "press-release", limit: 30 }).then((r) => r.data || []),
  ]);

  const items = [...news, ...press]
    .filter((p) => p?.slug)
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
    .slice(0, 40)
    .map((p) => {
      const url = `${SITE_URL}/media/${SECTION[p.type] || "nssec-news"}/${encodeURIComponent(p.slug)}`;
      const image = p.imageUrl ? `\n      <enclosure url="${escapeXml(p.imageUrl)}" type="image/jpeg" length="0" />` : "";
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <description>${escapeXml(p.excerpt || p.summary || "")}</description>
      <category>${p.type === "press-release" ? "Press Release" : "News"}</category>${
        p.publishedAt ? `\n      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>` : ""
      }${image}
    </item>`;
    });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`News & Press Releases | ${SITE.legalName}`)}</title>
    <link>${SITE_URL}/media/nssec-news</link>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${escapeXml(SITE.description)}</description>
    <language>en-NG</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join("\n")}
  </channel>
</rss>`;

  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=86400");
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function Rss() {
  return null;
}
