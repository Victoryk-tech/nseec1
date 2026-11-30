import Seo from "@/components/shared/Seo";
import NewsArticlePage from "@/components/landingpages/media/nssec-news/article/NewsArticlePage";
import { newsArticleSchema } from "@/lib/seo/structuredData";
import { SITE_URL } from "@/lib/seo/config";
import { getNewsSlugs, getNewsMeta, toStaticProps } from "@/lib/server/content";

export default function NssecNewsArticleRoute({ slug, meta: post }) {
  const url = `${SITE_URL}/media/nssec-news/${slug}`;

  if (!post) return <><Seo title="NSSEC News" alternates={{ canonical: url }} /><NewsArticlePage slug={slug} /></>;

  const description = post.seoDescription || post.excerpt || "";
  const imageUrl = post.openGraphImageUrl || post.imageUrl || `${SITE_URL}/nssec.jpeg`;
  const publishedAt = post.publishedAt || post._createdAt;

  return (
    <>
      <Seo
        title={post.seoTitle || `${post.title} | NSSEC News`}
        description={description}
        keywords={post.seoKeywords?.length ? post.seoKeywords : ["NSSEC", "Nigeria Education", ...(post.hashtags || [])]}
        alternates={{ canonical: url }}
        openGraph={{
          title: post.title,
          description,
          url,
          type: "article",
          publishedTime: publishedAt,
          tags: post.hashtags || [],
          images: [{ url: imageUrl, width: 1200, height: 630, alt: post.title }],
        }}
        twitter={{ title: post.title, description, images: [imageUrl] }}
        jsonLd={newsArticleSchema({
          title: post.title,
          description: post.excerpt || description,
          imageUrl,
          publishedAt,
          slug,
          author: post.author?.name,
          hashtags: post.hashtags || [],
        })}
      />
      <NewsArticlePage slug={slug} />
    </>
  );
}

export async function getStaticPaths() {
  const slugs = await getNewsSlugs();
  return { paths: slugs.map((slug) => ({ params: { slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  return toStaticProps(await getNewsMeta(params.slug), { slug: params.slug });
}
