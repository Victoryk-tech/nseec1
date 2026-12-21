import { findPostSection } from "@/lib/server/content";

// Old flat /media/:slug links → the post's current section.
export default function LegacyMediaRoute() {
  return null;
}

export async function getServerSideProps({ params }) {
  const section = await findPostSection(params.slug);
  if (!section) return { notFound: true };
  // Permanent so search engines transfer ranking to the new URL.
  return { redirect: { destination: `/media/${section}/${params.slug}`, permanent: true } };
}
