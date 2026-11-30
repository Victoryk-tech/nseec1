import Seo from "@/components/shared/Seo";
import PublishDetailPage from "@/components/landingpages/publications/publish/PublishDetailPage";
import { publications } from "@/lib/data/publications";

export default function PublishRoute({ slug, label }) {
  return (
    <>
      <Seo
        title={`${label} | Publications`}
        description={`${label} — official publication of the National Senior Secondary Education Commission (NSSEC).`}
        keywords={["NSSEC", "Publication", label, "Nigeria Education"]}
      />
      <PublishDetailPage slug={slug} />
    </>
  );
}

export function getStaticPaths() {
  return { paths: publications.map(({ slug }) => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  const pub = publications.find((p) => p.slug === params.slug);
  return { props: { slug: params.slug, label: pub.label } };
}
