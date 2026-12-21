import { SITE, SITE_URL } from "./config";

const BASE = SITE_URL;

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "GovernmentOrganization",
    "@id": `${BASE}/#organization`,
    name: "National Senior Secondary Education Commission (NSSEC)",
    alternateName: "NSSEC",
    url: BASE,
    logo: `${BASE}/nssec.jpeg`,
    sameAs: SITE.social,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: SITE.telephone,
      contactType: "customer service",
      email: SITE.email,
      areaServed: "NG",
      availableLanguage: ["English"],
    },
  };
}

/** A department or unit of the Commission (shape from lib/data/departments|units). */
export function orgUnitSchema(item) {
  return {
    "@context": "https://schema.org",
    "@type": "GovernmentOrganization",
    name: item.name,
    description: item.description,
    url: `${BASE}${item.path}`,
    ...(item.email && { email: item.email }),
    parentOrganization: { "@id": `${BASE}/#organization` },
    ...(item.head && {
      employee: {
        "@type": "Person",
        name: item.head,
        ...(item.headTitle && { jobTitle: item.headTitle }),
        ...(item.email && { email: item.email }),
      },
    }),
  };
}

// No SearchAction: the site has no /search page, and pointing one at a
// non-existent URL makes the sitelinks search box markup invalid.
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BASE}/#website`,
    name: "NSSEC | National Senior Secondary Education Commission",
    url: BASE,
    publisher: { "@id": `${BASE}/#organization` },
    inLanguage: "en-NG",
  };
}

/**
 * @param {{ title: string, description: string, imageUrl?: string, publishedAt?: string, slug: string, author?: string, hashtags?: string[] }} post
 */
const PUBLISHER = {
  "@type": "GovernmentOrganization",
  "@id": `${BASE}/#organization`,
  name: "National Senior Secondary Education Commission (NSSEC)",
  logo: { "@type": "ImageObject", url: `${BASE}/nssec.jpeg` },
};

export function newsArticleSchema({
  title, description, imageUrl, publishedAt, modifiedAt, slug, author, hashtags = [], section, wordCount,
}) {
  const published = publishedAt || new Date().toISOString();
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: String(title || "").slice(0, 110),
    description: description || "",
    image: imageUrl ? [imageUrl] : [`${BASE}/nssec.jpeg`],
    datePublished: published,
    dateModified: modifiedAt || published,
    author: author && author !== "NSSEC"
      ? { "@type": "Person", name: author }
      : { "@type": "Organization", name: "NSSEC", url: BASE },
    publisher: PUBLISHER,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${BASE}/media/nssec-news/${slug}` },
    ...(section && { articleSection: section }),
    ...(wordCount && { wordCount }),
    keywords: [...new Set(hashtags)].join(", "),
    inLanguage: "en-NG",
  };
}

/** BreadcrumbList from [{ name, path }]. */
export function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${BASE}${item.path}`,
    })),
  };
}

/**
 * @param {{ title: string, description: string, imageUrl?: string, publishedAt?: string, slug: string, hashtags?: string[] }} pr
 */
export function pressReleaseSchema({ title, description, imageUrl, publishedAt, slug, hashtags = [] }) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: title,
    description: description || "",
    image: imageUrl ? [imageUrl] : [`${BASE}/nssec.jpeg`],
    datePublished: publishedAt || new Date().toISOString(),
    dateModified: publishedAt || new Date().toISOString(),
    author: {
      "@type": "Organization",
      name: "National Senior Secondary Education Commission (NSSEC)",
    },
    publisher: {
      "@type": "Organization",
      name: "National Senior Secondary Education Commission (NSSEC)",
      logo: { "@type": "ImageObject", url: `${BASE}/nssec.jpeg` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${BASE}/media/press-release/${slug}` },
    keywords: hashtags.join(", "),
    about: { "@type": "Thing", name: "Senior Secondary Education Nigeria" },
  };
}

/**
 * @param {{ title: string, description: string, coverImageUrl?: string, publishedAt?: string, slug: string, author?: string, fileSize?: string, pageCount?: number }} pub
 */
export function publicationSchema({ title, description, coverImageUrl, publishedAt, slug, author, fileSize, pageCount }) {
  return {
    "@context": "https://schema.org",
    "@type": "Book",
    name: title,
    description: description || "",
    image: coverImageUrl || `${BASE}/nssec.jpeg`,
    datePublished: publishedAt ? publishedAt.split("T")[0] : undefined,
    author: {
      "@type": author ? "Person" : "Organization",
      name: author || "National Senior Secondary Education Commission (NSSEC)",
    },
    publisher: {
      "@type": "Organization",
      name: "National Senior Secondary Education Commission (NSSEC)",
    },
    url: `${BASE}/publications/${slug}`,
    numberOfPages: pageCount,
    ...(fileSize ? { size: fileSize } : {}),
    inLanguage: "en-NG",
  };
}

/**
 * @param {{ title: string, description: string, imageUrl?: string, publishedAt?: string, slug: string, photoCount?: number }} album
 */
export function photoGallerySchema({ title, description, imageUrl, publishedAt, slug, photoCount }) {
  return {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: title,
    description: description || "",
    image: imageUrl || `${BASE}/nssec.jpeg`,
    datePublished: publishedAt || new Date().toISOString(),
    publisher: {
      "@type": "Organization",
      name: "National Senior Secondary Education Commission (NSSEC)",
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${BASE}/media/photo-gallery/${slug}` },
    ...(photoCount ? { numberOfItems: photoCount } : {}),
  };
}
