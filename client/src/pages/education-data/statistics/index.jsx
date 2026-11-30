import Seo from "@/components/shared/Seo";
import { StatisticsOverview } from "@/components/landingpages/education-data/statistics";

const metadata = {
  title: "Digest of Statistics | Education Data | NSSEC",
  description:
    "National statistics overview for Nigeria's senior secondary education system — schools, enrollment, teaching staff, infrastructure and safety.",
  alternates: { canonical: "/education-data/statistics" },
  openGraph: {
    title: "Digest of Statistics | NSSEC",
    description: "National overview statistics for Nigeria's senior secondary education system.",
    url: "https://nssec.gov.ng/education-data/statistics",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Digest of Statistics | NSSEC" },
};

export default function StatisticsPage() {
  return (
    <>
      <Seo {...metadata} />
      <StatisticsOverview />
    </>
  );
}
