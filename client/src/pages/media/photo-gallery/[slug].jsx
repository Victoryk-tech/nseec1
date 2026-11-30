import Seo from "@/components/shared/Seo";
import GalleryDetailPage from "@/components/landingpages/media/photo-gallery/GalleryDetailPage";
import { photoGallerySchema } from "@/lib/seo/structuredData";
import { SITE_URL } from "@/lib/seo/config";
import { getGallerySlugs, getGalleryAlbum, toStaticProps } from "@/lib/server/content";

export default function GalleryAlbumRoute({ slug, meta: album }) {
  const url = `${SITE_URL}/media/photo-gallery/${slug}`;

  if (!album) return <><Seo title="Photo Gallery" alternates={{ canonical: url }} /><GalleryDetailPage slug={slug} /></>;

  const photoCount = album.images?.length || 0;
  const coverUrl = album.thumbnailUrl || album.images?.[0]?.imageUrl || `${SITE_URL}/nssec.jpeg`;
  const description = album.description || `View ${photoCount} photos from ${album.title}`;

  return (
    <>
      <Seo
        title={`${album.title} | Photo Gallery | NSSEC`}
        description={description}
        alternates={{ canonical: url }}
        openGraph={{
          title: album.title,
          description: album.description || `${photoCount} photos`,
          url,
          images: [{ url: coverUrl, width: 1200, height: 630, alt: album.title }],
        }}
        twitter={{ title: album.title, images: [coverUrl] }}
        jsonLd={photoGallerySchema({
          title: album.title,
          description: album.description,
          imageUrl: coverUrl,
          publishedAt: album.publishedAt || album.createdAt,
          slug,
          photoCount,
        })}
      />
      <GalleryDetailPage slug={slug} />
    </>
  );
}

export async function getStaticPaths() {
  const slugs = await getGallerySlugs();
  return { paths: slugs.map((slug) => ({ params: { slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  return toStaticProps(await getGalleryAlbum(params.slug), { slug: params.slug });
}
