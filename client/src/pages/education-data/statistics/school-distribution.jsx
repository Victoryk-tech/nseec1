import Seo from "@/components/shared/Seo";
import { SchoolDistribution } from "@/components/landingpages/education-data/statistics";

const metadata = {
  title: "School Distribution | Digest of Statistics | NSSEC",
  description: "Distribution of senior secondary schools by ownership type, geo-political zone, and state across Nigeria.",
  alternates: { canonical: "/education-data/statistics/school-distribution" },
  openGraph: {
    title: "School Distribution | NSSEC",
    description: "Distribution of senior secondary schools by ownership type, geo-political zone, and state.",
    url: "https://nssec.gov.ng/education-data/statistics/school-distribution",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "School Distribution | NSSEC" },
};

export default function SchoolDistributionPage() {
  return (
    <>
      <Seo {...metadata} />
      <SchoolDistribution />
    </>
  );
}
