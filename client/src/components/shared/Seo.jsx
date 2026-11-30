import Head from "next/head";
import { useRouter } from "next/router";
import { SITE, absoluteUrl } from "@/lib/seo/config";

/**
 * Per-page <head> manager for the Pages Router.
 *
 * Accepts the same shape as an App Router `metadata` object
 * (title, description, keywords, alternates.canonical, openGraph, twitter, robots)
 * so page metadata stays readable, plus:
 *   - noindex: shorthand for robots { index: false, follow: false }
 *   - jsonLd:  one object or an array of schema.org objects
 *
 * Every tag is keyed so a page's values override the defaults rather than duplicate them.
 */
export default function Seo({
  title,
  description,
  keywords,
  alternates,
  openGraph = {},
  twitter = {},
  robots,
  noindex = false,
  jsonLd,
}) {
  const { asPath } = useRouter();
  const path = (asPath || "/").split(/[?#]/)[0];

  // Append the brand only when the title doesn't already carry it.
  const hasBrand = /NSSEC|National Senior Secondary Education Commission/i.test(title || "");
  const fullTitle = !title ? SITE.defaultTitle : hasBrand ? title : `${title}${SITE.titleSuffix}`;
  const desc = description || SITE.description;
  const canonical = absoluteUrl(alternates?.canonical || path);

  const index = noindex ? false : robots?.index ?? true;
  const follow = noindex ? false : robots?.follow ?? true;
  const robotsContent =
    index && follow
      ? "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
      : `${index ? "index" : "noindex"}, ${follow ? "follow" : "nofollow"}`;

  const ogImages = (openGraph.images?.length ? openGraph.images : [SITE.image]).map((img) =>
    typeof img === "string" ? { url: img } : img
  );
  const twitterImage = [].concat(twitter.images || [])[0] || ogImages[0]?.url;
  const keywordList = Array.isArray(keywords) ? keywords.filter(Boolean).join(", ") : keywords;
  const ogType = openGraph.type || "website";
  const schemas = [].concat(jsonLd || []).filter(Boolean);

  return (
    <Head>
      <title key="title">{fullTitle}</title>
      <meta key="description" name="description" content={desc} />
      {keywordList ? <meta key="keywords" name="keywords" content={keywordList} /> : null}
      <meta key="robots" name="robots" content={robotsContent} />
      {index ? <link key="canonical" rel="canonical" href={canonical} /> : null}

      <meta key="og:type" property="og:type" content={ogType} />
      <meta key="og:site_name" property="og:site_name" content={openGraph.siteName || SITE.name} />
      <meta key="og:locale" property="og:locale" content={openGraph.locale || SITE.locale} />
      <meta key="og:title" property="og:title" content={openGraph.title || fullTitle} />
      <meta key="og:description" property="og:description" content={openGraph.description || desc} />
      <meta key="og:url" property="og:url" content={absoluteUrl(openGraph.url || canonical)} />
      {ogImages.flatMap((img, i) => [
        <meta key={`og:image:${i}`} property="og:image" content={absoluteUrl(img.url)} />,
        img.width ? <meta key={`og:image:w:${i}`} property="og:image:width" content={String(img.width)} /> : null,
        img.height ? <meta key={`og:image:h:${i}`} property="og:image:height" content={String(img.height)} /> : null,
        img.alt ? <meta key={`og:image:alt:${i}`} property="og:image:alt" content={img.alt} /> : null,
      ])}
      {ogType === "article" && openGraph.publishedTime ? (
        <meta key="article:published_time" property="article:published_time" content={openGraph.publishedTime} />
      ) : null}
      {ogType === "article" && openGraph.modifiedTime ? (
        <meta key="article:modified_time" property="article:modified_time" content={openGraph.modifiedTime} />
      ) : null}
      {ogType === "article" && openGraph.section ? (
        <meta key="article:section" property="article:section" content={openGraph.section} />
      ) : null}
      {ogType === "article"
        ? (openGraph.tags || []).map((tag, i) => <meta key={`article:tag:${i}`} property="article:tag" content={tag} />)
        : null}

      <meta key="twitter:card" name="twitter:card" content={twitter.card || "summary_large_image"} />
      <meta key="twitter:site" name="twitter:site" content={twitter.site || SITE.twitter} />
      <meta key="twitter:creator" name="twitter:creator" content={twitter.creator || SITE.twitter} />
      <meta key="twitter:title" name="twitter:title" content={twitter.title || openGraph.title || fullTitle} />
      <meta
        key="twitter:description"
        name="twitter:description"
        content={twitter.description || openGraph.description || desc}
      />
      {twitterImage ? <meta key="twitter:image" name="twitter:image" content={absoluteUrl(twitterImage)} /> : null}

      {schemas.map((schema, i) => (
        <script
          key={`jsonld-${i}`}
          type="application/ld+json"
          // Escape "<" so CMS content can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
        />
      ))}
    </Head>
  );
}
