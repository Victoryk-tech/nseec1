import Seo from "@/components/shared/Seo";
import DepartmentDetailPage from "@/components/landingpages/departments/DepartmentDetailPage";
import { DEPARTMENTS } from "@/lib/data/departments-units-data";
import { orgUnitSchema } from "@/lib/seo/structuredData";

export default function DepartmentRoute({ slug }) {
  const dept = DEPARTMENTS.find((d) => d.slug === slug);

  return (
    <>
      <Seo
        title={`${dept.name} | National Senior Secondary Education Commission`}
        description={dept.description}
        keywords={[dept.name, dept.short, "NSSEC department", dept.head, "National Senior Secondary Education Commission", "Nigeria education"]}
        alternates={{ canonical: dept.path }}
        openGraph={{
          title: `${dept.name} | NSSEC`,
          description: dept.description,
          url: dept.path,
          siteName: "National Senior Secondary Education Commission",
          ...(dept.photo && { images: [{ url: dept.photo, width: 1200, height: 630, alt: dept.head }] }),
        }}
        twitter={{ title: `${dept.name} | NSSEC`, description: dept.description }}
        jsonLd={orgUnitSchema(dept)}
      />
      <DepartmentDetailPage dept={dept} />
    </>
  );
}

export function getStaticPaths() {
  return { paths: DEPARTMENTS.map(({ slug }) => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  return { props: { slug: params.slug } };
}
