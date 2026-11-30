import Seo from "@/components/shared/Seo";
import PublicationDetailPage from "@/components/landingpages/publications/PublicationDetailPage";
import { publicationSchema } from "@/lib/seo/structuredData";
import { SITE_URL } from "@/lib/seo/config";
import { getPublicationSlugs, getPublication, toStaticProps } from "@/lib/server/content";

export default function PublicationDetailRoute({ slug, meta: pub }) {
  const url = `${SITE_URL}/publications/${slug}`;

  if (!pub) return <><Seo title="Publications" alternates={{ canonical: url }} /><PublicationDetailPage slug={slug} /></>;

  const details = [pub.fileSize, pub.pageCount ? `${pub.pageCount} pages` : null].filter(Boolean).join(" • ");
  const summary = pub.description || `Download ${pub.title}`;
  const cover = pub.coverImageUrl || `${SITE_URL}/nssec.jpeg`;

  return (
    <>
      <Seo
        title={`${pub.title} | Publications | NSSEC`}
        description={`${summary}${details ? ` (${details})` : ""}`}
        keywords={["NSSEC", "Publication", pub.category, "Nigeria Education", "PDF Download"]}
        alternates={{ canonical: url }}
        openGraph={{
          title: pub.title,
          description: summary,
          url,
          type: "article",
          publishedTime: pub.publishedAt || pub.createdAt,
          images: [{ url: cover, width: 1200, height: 630, alt: pub.title }],
        }}
        twitter={{ title: pub.title, description: pub.description || "", images: [cover] }}
        jsonLd={publicationSchema({
          title: pub.title,
          description: pub.description,
          coverImageUrl: pub.coverImageUrl,
          publishedAt: pub.publishedAt || pub.createdAt,
          slug,
          author: pub.author,
          fileSize: pub.fileSize,
          pageCount: pub.pageCount,
        })}
      />
      <PublicationDetailPage slug={slug} />
    </>
  );
}

export async function getStaticPaths() {
  const slugs = await getPublicationSlugs();
  return { paths: slugs.map((slug) => ({ params: { slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  return toStaticProps(await getPublication(params.slug), { slug: params.slug });
}
