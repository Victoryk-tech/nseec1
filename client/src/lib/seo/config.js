// Single source of truth for site-wide SEO values.
// Override the domain per environment with NEXT_PUBLIC_SITE_URL (no trailing slash).

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nssec.gov.ng").replace(/\/+$/, "");

export const SITE = {
  url: SITE_URL,
  name: "NSSEC",
  legalName: "National Senior Secondary Education Commission",
  defaultTitle: "NSSEC | National Senior Secondary Education Commission, Nigeria",
  titleSeparator: " | ",
  titleSuffix: " | NSSEC",
  description:
    "The National Senior Secondary Education Commission (NSSEC) regulates, funds and assures the quality of senior secondary education in Nigeria — school standards, teacher development, TVET, education data, monitoring & evaluation and intervention projects across all 36 states and the FCT.",
  // Site-wide keywords, merged (deduplicated) with each page's own keywords.
  keywords: [
    "NSSEC",
    "National Senior Secondary Education Commission",
    "NSSEC Nigeria",
    "Senior Secondary Education Nigeria",
    "Senior Secondary Schools in Nigeria",
    "Secondary Education Commission",
    "Federal Ministry of Education Nigeria",
    "Nigeria Education Regulation",
    "Education Quality Assurance Nigeria",
    "School Monitoring and Evaluation",
    "Senior Secondary School Statistics",
    "Nigeria Education Data",
    "Teacher Training Nigeria",
    "TVET Nigeria",
    "Safe Schools Initiative",
    "School Infrastructure Intervention",
    "NSSEC News",
    "NSSEC Publications",
    "Abuja",
  ],
  // Search Console / Bing ownership tokens (set in the hosting environment).
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || "",
  },
  locale: "en_NG",
  image: { url: "/nssec.jpeg", width: 1200, height: 630, alt: "NSSEC | National Senior Secondary Education Commission" },
  twitter: "@NSSEC_Nigeria",
  themeColor: "#ffffff",
  email: "admin@nssec.gov.ng",
  telephone: "+234-905-555-7119",
  social: [
    "https://twitter.com/nssec_ng",
    "https://facebook.com/nssecng",
    "https://instagram.com/nssec_ng",
    "https://linkedin.com/company/nssec-ng",
    "https://youtube.com/@nssec",
  ],
};

/** Turn a site-relative path or URL into an absolute URL on SITE_URL. */
export function absoluteUrl(pathOrUrl = "/") {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
