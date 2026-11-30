import { getLegacyMediaPost } from "@/lib/server/content";

// Old flat /media/:slug links → their new category route.
const CATEGORY_MAP = {
  "nssec-news": "nssec-news",
  "news-headlines": "nssec-news",
  "photo-gallery": "photo-gallery",
  gallery: "photo-gallery",
  "press-release": "press-release",
};

export default function LegacyMediaRoute() {
  return null;
}

export async function getServerSideProps({ params }) {
  const { data: post } = await getLegacyMediaPost(params.slug);
  if (!post?.slug) return { notFound: true };
  const category = CATEGORY_MAP[post.mainCategory] || "nssec-news";
  // Permanent so search engines transfer ranking to the new URL.
  return { redirect: { destination: `/media/${category}/${post.slug}`, permanent: true } };
}
