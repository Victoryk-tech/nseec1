// Single source of truth for site-wide SEO values.
// Override the domain per environment with NEXT_PUBLIC_SITE_URL (no trailing slash).

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nssec.gov.ng").replace(/\/+$/, "");

export const SITE = {
  url: SITE_URL,
  name: "NSSEC",
  legalName: "National Senior Secondary Education Commission",
  defaultTitle: "NSSEC - National Senior Secondary Education Commission (NSSEC)",
  titleSuffix: " | NSSEC",
  description:
    "The National Senior Secondary Education Commission (NSSEC) is a regulatory body established to oversee and elevate the quality of senior secondary education in Nigeria. We ensure quality assurance and standardize senior secondary education nationwide.",
  keywords: [
    "NSSEC",
    "Nigeria Education",
    "Senior Secondary Education",
    "Education Commission",
    "Nigeria Schools",
    "Education Regulation",
    "Secondary Education Nigeria",
  ],
  locale: "en_NG",
  image: { url: "/nssec.jpeg", width: 1200, height: 630, alt: "NSSEC - National Senior Secondary Education Commission" },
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
