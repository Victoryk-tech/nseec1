import { SITE_URL } from "@/lib/seo/config";
import { DEPARTMENTS, UNITS } from "@/lib/data/departments-units-data";
import { publications } from "@/lib/data/publications";
import {
  getPostSitemapEntries,
  getTaxonomy,
  getGallerySlugs,
  getPublicationSlugs,
} from "@/lib/server/content";

// [path, changefreq, priority]
const STATIC_ROUTES = [
  ["/", "weekly", 1.0],
  ["/about", "monthly", 0.8],
  ["/about/nssec-in-brief", "monthly", 0.7],
  ["/about/mission-vision", "monthly", 0.7],
  ["/about/executive-secretary", "monthly", 0.7],
  ["/about/governing-board", "monthly", 0.6],
  ["/about/managing-team", "monthly", 0.6],
  ["/about/organogram", "monthly", 0.6],
  ["/about/zonal-offices", "monthly", 0.6],
  ["/about/development-partners", "monthly", 0.6],
  ["/contact", "monthly", 0.7],
  ["/departments", "monthly", 0.7],
  ["/departments/quality-assurance/monitoring-evaluation", "monthly", 0.6],
  ["/unit", "monthly", 0.7],
  ["/programs", "monthly", 0.8],
  ["/programs/advocacy-sensitization", "monthly", 0.6],
  ["/programs/monitoring-learning", "monthly", 0.6],
  ["/programs/reskilling-teachers", "monthly", 0.6],
  ["/programs/robotics-ai", "monthly", 0.6],
  ["/programs/safe-school", "monthly", 0.6],
  ["/programs/school-management", "monthly", 0.6],
  ["/programs/tvet", "monthly", 0.6],
  ["/projects/constituency-projects", "monthly", 0.6],
  ["/projects/nssec-intervention", "monthly", 0.6],
  ["/constituency-projects", "monthly", 0.5],
  ["/education-data", "monthly", 0.8],
  ["/education-data/statistics", "monthly", 0.7],
  ["/education-data/statistics/school-distribution", "monthly", 0.6],
  ["/education-data/statistics/student-enrollment", "monthly", 0.6],
  ["/education-data/statistics/teaching-staff", "monthly", 0.6],
  ["/education-data/statistics/infrastructure", "monthly", 0.6],
  ["/education-data/statistics/safety-security", "monthly", 0.6],
  ["/education-data/statistics/trends-analysis", "monthly", 0.6],
  ["/education-data/demographics", "monthly", 0.7],
  ["/education-data/demographics/enrollment", "monthly", 0.6],
  ["/education-data/demographics/facilities", "monthly", 0.6],
  ["/education-data/demographics/ownership-type", "monthly", 0.6],
  ["/education-data/demographics/schools-directory", "weekly", 0.7],
  ["/education-data/demographics/teachers-staff", "monthly", 0.6],
  ["/education-data/demographics/trends", "monthly", 0.6],
  ["/media/nssec-news", "daily", 0.9],
  ["/media/press-release", "daily", 0.8],
  ["/media/photo-gallery", "weekly", 0.7],
  ["/publications", "weekly", 0.8],
];

const escapeXml = (s) =>
  s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

function urlEntry(path, changefreq, priority, lastmod) {
  return `  <url>
    <loc>${escapeXml(`${SITE_URL}${path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority.toFixed(1)}</priority>
  </url>`;
}

export async function getServerSideProps({ res }) {
  const now = new Date().toISOString();
  // Each source is time-boxed and fails soft to [], so one slow backend can't break the sitemap.
  const [news, press, gallery, pubs, taxonomy] = await Promise.all([
    getPostSitemapEntries("news"),
    getPostSitemapEntries("press-release"),
    getGallerySlugs(),
    getPublicationSlugs(),
    getTaxonomy().then((r) => r.data || { categories: [], tags: [] }),
  ]);
  const lastmod = (d) => (d ? new Date(d).toISOString() : now);

  const entries = [
    ...STATIC_ROUTES.map(([p, f, pr]) => urlEntry(p, f, pr, now)),
    ...DEPARTMENTS.map((d) => urlEntry(d.path, "monthly", 0.7, now)),
    ...UNITS.map((u) => urlEntry(u.path, "monthly", 0.6, now)),
    ...publications.map((p) => urlEntry(`/publish/${p.slug}`, "monthly", 0.5, now)),
    ...news.map((s) => urlEntry(`/media/nssec-news/${encodeURIComponent(s.slug)}`, "weekly", 0.8, lastmod(s.updatedAt))),
    ...press.map((s) => urlEntry(`/media/press-release/${encodeURIComponent(s.slug)}`, "monthly", 0.7, lastmod(s.updatedAt))),
    ...taxonomy.categories.map((c) => urlEntry(`/category/${encodeURIComponent(c.slug)}`, "weekly", 0.6, now)),
    ...taxonomy.tags.map((t) => urlEntry(`/tag/${encodeURIComponent(t.slug)}`, "weekly", 0.4, now)),
    ...gallery.map((s) => urlEntry(`/media/photo-gallery/${encodeURIComponent(s)}`, "monthly", 0.6, now)),
    ...pubs.map((s) => urlEntry(`/publications/${encodeURIComponent(s)}`, "monthly", 0.7, now)),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function Sitemap() {
  return null;
}
