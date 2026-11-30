import Seo from "@/components/shared/Seo";
import UnitDetailPage from "@/components/landingpages/units/UnitDetailPage";
import { UNITS } from "@/lib/data/departments-units-data";
import { orgUnitSchema } from "@/lib/seo/structuredData";

export default function UnitRoute({ slug }) {
  const unit = UNITS.find((u) => u.slug === slug);

  return (
    <>
      <Seo
        title={`${unit.name} | National Senior Secondary Education Commission`}
        description={unit.description}
        keywords={[unit.name, unit.short, "NSSEC unit", unit.head, "National Senior Secondary Education Commission", "Nigeria education"]}
        alternates={{ canonical: unit.path }}
        openGraph={{
          title: `${unit.name} | NSSEC`,
          description: unit.description,
          url: unit.path,
          siteName: "National Senior Secondary Education Commission",
          ...(unit.photo && { images: [{ url: unit.photo, width: 1200, height: 630, alt: unit.head }] }),
        }}
        twitter={{ title: `${unit.name} | NSSEC`, description: unit.description }}
        jsonLd={orgUnitSchema(unit)}
      />
      <UnitDetailPage unit={unit} />
    </>
  );
}

export function getStaticPaths() {
  return { paths: UNITS.map(({ slug }) => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  return { props: { slug: params.slug } };
}
