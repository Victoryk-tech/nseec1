import Seo from "@/components/shared/Seo";
import CategoryPage from "@/components/landingpages/media/category/CategoryPage";
import { breadcrumbSchema } from "@/lib/seo/structuredData";
import { getPosts, getTaxonomy, REVALIDATE } from "@/lib/server/content";

export default function TagRoute({ slug, title, description, posts }) {
  const desc = description || `NSSEC news and press releases tagged “${title}”.`;
  return (
    <>
      <Seo
        title={`#${title} | NSSEC News`}
        description={desc}
        alternates={{ canonical: `/tag/${slug}` }}
        openGraph={{ title: `#${title}`, description: desc }}
        twitter={{ title: `#${title}`, description: desc }}
        jsonLd={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "NSSEC News", path: "/media/nssec-news" },
          { name: `#${title}`, path: `/tag/${slug}` },
        ])}
      />
      <CategoryPage title={`#${title}`} description={description} posts={posts} kind="Tag" />
    </>
  );
}

export function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const { data: taxonomy, error: taxError } = await getTaxonomy();
  const tag = taxonomy?.tags.find((t) => t.slug === params.slug);
  if (!tag) return { notFound: true, revalidate: taxError ? REVALIDATE.retry : REVALIDATE.listing };

  const { data, error } = await getPosts({ tag: params.slug });
  return {
    props: { slug: params.slug, title: tag.title, description: tag.description || null, posts: data || [] },
    revalidate: error ? REVALIDATE.retry : REVALIDATE.listing,
  };
}
