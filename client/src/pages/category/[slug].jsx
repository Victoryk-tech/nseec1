import Seo from "@/components/shared/Seo";
import CategoryPage from "@/components/landingpages/media/category/CategoryPage";
import { breadcrumbSchema } from "@/lib/seo/structuredData";
import { getPosts, getTaxonomy, REVALIDATE } from "@/lib/server/content";

// Old section slugs from the Sanity era still resolve to a full listing.
const SECTIONS = {
  "press-release": { type: "press-release", title: "Press Releases" },
  "nssec-news": { type: "news", title: "NSSEC News" },
  "news-headlines": { type: "news", title: "NSSEC News" },
};

export default function CategoryRoute({ slug, title, description, posts }) {
  const desc = description || `NSSEC news and press releases about ${title}.`;
  return (
    <>
      <Seo
        title={`${title} | NSSEC News`}
        description={desc}
        alternates={{ canonical: `/category/${slug}` }}
        openGraph={{ title, description: desc }}
        twitter={{ title, description: desc }}
        jsonLd={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "NSSEC News", path: "/media/nssec-news" },
          { name: title, path: `/category/${slug}` },
        ])}
      />
      <CategoryPage title={title} description={description} posts={posts} kind="Category" />
    </>
  );
}

export function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const section = SECTIONS[params.slug];
  if (section) {
    const { data, error } = await getPosts({ type: section.type });
    return {
      props: { slug: params.slug, title: section.title, description: null, posts: data || [] },
      revalidate: error ? REVALIDATE.retry : REVALIDATE.listing,
    };
  }

  const { data: taxonomy, error: taxError } = await getTaxonomy();
  const category = taxonomy?.categories.find((c) => c.slug === params.slug);
  if (!category) return taxError ? { notFound: true, revalidate: REVALIDATE.retry } : { notFound: true, revalidate: REVALIDATE.listing };

  const { data, error } = await getPosts({ category: params.slug });
  return {
    props: { slug: params.slug, title: category.title, description: category.description || null, posts: data || [] },
    revalidate: error ? REVALIDATE.retry : REVALIDATE.listing,
  };
}
