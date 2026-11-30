import Seo from "@/components/shared/Seo";
import PressReleaseDetailPage from "@/components/landingpages/media/press-release/PressReleaseDetailPage";
import { pressReleaseSchema } from "@/lib/seo/structuredData";
import { SITE_URL } from "@/lib/seo/config";
import { getPressReleaseSlugs, getPressReleaseMeta, toStaticProps } from "@/lib/server/content";

export default function PressReleaseDetailRoute({ slug, meta: pr }) {
  const url = `${SITE_URL}/media/press-release/${slug}`;

  if (!pr) return <><Seo title="Press Release" alternates={{ canonical: url }} /><PressReleaseDetailPage slug={slug} /></>;

  const desc = pr.summary || pr.description || "";
  const categoryNames = (pr.categories || []).map((c) => c.title);
  const tagNames = (pr.tags || []).map((t) => t.title);
  const publishedAt = pr.publishedAt || pr._createdAt;
  const image = `${SITE_URL}/nssec.jpeg`;

  return (
    <>
      <Seo
        title={`${pr.title} | Press Release | NSSEC`}
        description={desc.slice(0, 160)}
        keywords={["NSSEC", "Press Release", "Nigeria Education", ...categoryNames, ...tagNames, ...(pr.hashtags || [])]}
        alternates={{ canonical: url }}
        openGraph={{
          title: pr.title,
          description: desc.slice(0, 200),
          url,
          type: "article",
          publishedTime: publishedAt,
          section: categoryNames[0] || "Press Release",
          tags: tagNames,
          images: [{ url: image, width: 1200, height: 630, alt: pr.title }],
        }}
        twitter={{ title: pr.title, description: desc.slice(0, 200), images: [image] }}
        jsonLd={pressReleaseSchema({
          title: pr.title,
          description: desc,
          publishedAt,
          slug,
          hashtags: pr.hashtags || [],
        })}
      />
      <PressReleaseDetailPage slug={slug} />
    </>
  );
}

export async function getStaticPaths() {
  const slugs = await getPressReleaseSlugs();
  return { paths: slugs.map((slug) => ({ params: { slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  return toStaticProps(await getPressReleaseMeta(params.slug), { slug: params.slug });
}
