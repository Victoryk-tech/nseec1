import Seo from "@/components/shared/Seo";
import NSSECNewsPage from "@/components/landingpages/media/nssec-news/NSSECNewsPage";
import { SITE_URL } from "@/lib/seo/config";
import { getPosts, REVALIDATE } from "@/lib/server/content";

const URL = `${SITE_URL}/media/nssec-news`;

export default function NSSECNewsRoute({ posts }) {
  return (
    <>
      <Seo
        title="NSSEC News | Media & News"
        description="Latest news, updates and activities from the National Senior Secondary Education Commission of Nigeria."
        keywords={["NSSEC News", "Education News Nigeria", "Senior Secondary Education", "NSSEC Updates", "Nigeria Education Commission"]}
        alternates={{ canonical: URL }}
        openGraph={{
          title: "NSSEC News | National Senior Secondary Education Commission",
          description: "Latest news and updates from NSSEC",
          url: URL,
        }}
        twitter={{ title: "NSSEC News", description: "Latest news and updates from NSSEC" }}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "NSSEC News",
          url: URL,
          isPartOf: { "@id": `${SITE_URL}/#website` },
          mainEntity: {
            "@type": "ItemList",
            itemListElement: posts.slice(0, 20).map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${URL}/${p.slug}`,
              name: p.title,
            })),
          },
        }}
      />
      <NSSECNewsPage posts={posts} />
    </>
  );
}

export async function getStaticProps() {
  const { data, error } = await getPosts({ type: "news" });
  return {
    props: { posts: data || [] },
    revalidate: error ? REVALIDATE.retry : REVALIDATE.listing,
  };
}
