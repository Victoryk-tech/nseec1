import Seo from "@/components/shared/Seo";
import NewsArticlePage from "@/components/landingpages/media/nssec-news/article/NewsArticlePage";
import { newsArticleSchema, breadcrumbSchema } from "@/lib/seo/structuredData";
import { SITE_URL } from "@/lib/seo/config";
import { getPostSlugs, getPost, toStaticProps } from "@/lib/server/content";

export default function NewsArticleRoute({ slug, meta }) {
  const post = meta?.post || null;
  const related = meta?.related || [];
  const url = `${SITE_URL}/media/nssec-news/${slug}`;

  if (!post) {
    return (
      <>
        <Seo title="NSSEC News" alternates={{ canonical: url }} />
        <NewsArticlePage post={null} />
      </>
    );
  }

  const description = post.seoDescription || post.excerpt || post.summary || "";
  const imageUrl = post.ogImageUrl || post.imageUrl || `${SITE_URL}/nssec.jpeg`;
  const publishedAt = post.publishedAt || post.createdAt;

  return (
    <>
      <Seo
        title={post.seoTitle || `${post.title} | NSSEC News`}
        description={description.slice(0, 160)}
        keywords={post.seoKeywords?.length ? post.seoKeywords : ["NSSEC", "Nigeria Education", ...post.tags.map((t) => t.title), ...(post.hashtags || [])]}
        alternates={{ canonical: url }}
        openGraph={{
          title: post.title,
          description,
          url,
          type: "article",
          publishedTime: publishedAt,
          modifiedTime: post.updatedAt,
          section: post.categories[0]?.title,
          tags: post.tags.map((t) => t.title),
          images: [{ url: imageUrl, width: 1200, height: 630, alt: post.featuredImage?.alt || post.title }],
        }}
        twitter={{ title: post.title, description, images: [imageUrl] }}
        jsonLd={[
          newsArticleSchema({
            title: post.title,
            description,
            imageUrl,
            publishedAt,
            modifiedAt: post.updatedAt,
            slug,
            author: post.author?.name,
            hashtags: [...post.tags.map((t) => t.title), ...(post.hashtags || [])],
            section: post.categories[0]?.title,
            wordCount: post.readingTime ? post.readingTime * 200 : undefined,
          }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "NSSEC News", path: "/media/nssec-news" },
            { name: post.title, path: `/media/nssec-news/${slug}` },
          ]),
        ]}
      />
      <NewsArticlePage post={post} related={related} />
    </>
  );
}

export async function getStaticPaths() {
  const slugs = await getPostSlugs("news");
  return { paths: slugs.map((slug) => ({ params: { slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  return toStaticProps(await getPost("news", params.slug), { slug: params.slug });
}
