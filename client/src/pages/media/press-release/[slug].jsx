import Seo from "@/components/shared/Seo";
import PressReleaseDetailPage from "@/components/landingpages/media/press-release/PressReleaseDetailPage";
import { pressReleaseSchema, breadcrumbSchema } from "@/lib/seo/structuredData";
import { SITE_URL } from "@/lib/seo/config";
import { getPostSlugs, getPost, toStaticProps } from "@/lib/server/content";

export default function PressReleaseDetailRoute({ slug, meta }) {
  const post = meta?.post || null;
  const url = `${SITE_URL}/media/press-release/${slug}`;

  if (!post) {
    return (
      <>
        <Seo title="Press Release" alternates={{ canonical: url }} />
        <PressReleaseDetailPage post={null} />
      </>
    );
  }

  const desc = post.seoDescription || post.summary || post.excerpt || "";
  const categoryNames = post.categories.map((c) => c.title);
  const tagNames = post.tags.map((t) => t.title);
  const publishedAt = post.publishedAt || post.createdAt;
  const image = post.ogImageUrl || post.imageUrl || `${SITE_URL}/nssec.jpeg`;

  return (
    <>
      <Seo
        title={post.seoTitle || `${post.title} | Press Release | NSSEC`}
        description={desc.slice(0, 160)}
        keywords={["NSSEC", "Press Release", "Nigeria Education", ...categoryNames, ...tagNames, ...(post.hashtags || [])]}
        alternates={{ canonical: url }}
        openGraph={{
          title: post.title,
          description: desc.slice(0, 200),
          url,
          type: "article",
          publishedTime: publishedAt,
          modifiedTime: post.updatedAt,
          section: categoryNames[0] || "Press Release",
          tags: tagNames,
          images: [{ url: image, width: 1200, height: 630, alt: post.title }],
        }}
        twitter={{ title: post.title, description: desc.slice(0, 200), images: [image] }}
        jsonLd={[
          pressReleaseSchema({ title: post.title, description: desc, imageUrl: image, publishedAt, slug, hashtags: post.hashtags || [] }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Press Releases", path: "/media/press-release" },
            { name: post.title, path: `/media/press-release/${slug}` },
          ]),
        ]}
      />
      <PressReleaseDetailPage post={post} related={meta.related || []} />
    </>
  );
}

export async function getStaticPaths() {
  const slugs = await getPostSlugs("press-release");
  return { paths: slugs.map((slug) => ({ params: { slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  return toStaticProps(await getPost("press-release", params.slug), { slug: params.slug });
}
