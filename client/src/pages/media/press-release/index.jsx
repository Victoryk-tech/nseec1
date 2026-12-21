import Seo from "@/components/shared/Seo";
import PressReleaseListPage from "@/components/landingpages/media/press-release/PressReleaseListPage";
import { SITE_URL } from "@/lib/seo/config";
import { getPosts, REVALIDATE } from "@/lib/server/content";

const URL = `${SITE_URL}/media/press-release`;
const DESCRIPTION =
  "Official NSSEC press releases and media coverage of the National Senior Secondary Education Commission's activities across Nigeria.";

export default function PressReleaseListRoute({ posts }) {
  return (
    <>
      <Seo
        title="Press Releases | NSSEC Media"
        description={DESCRIPTION}
        keywords={["NSSEC press release", "NSSEC media coverage", "Senior Secondary Education Nigeria news", "NSSEC announcements"]}
        alternates={{ canonical: URL }}
        openGraph={{ title: "NSSEC Press Releases", description: DESCRIPTION, url: URL }}
        twitter={{ title: "NSSEC Press Releases", description: DESCRIPTION }}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "NSSEC Press Releases",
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
      <PressReleaseListPage posts={posts} />
    </>
  );
}

export async function getStaticProps() {
  const { data, error } = await getPosts({ type: "press-release" });
  return {
    props: { posts: data || [] },
    revalidate: error ? REVALIDATE.retry : REVALIDATE.listing,
  };
}
