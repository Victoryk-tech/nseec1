import Seo from "@/components/shared/Seo";
import { DemographicsOverview } from "@/components/landingpages/education-data/demographics";

const metadata = {
  title: "Senior Secondary School Demographics | NSSEC",
  description:
    "Demographic profile of Nigeria's senior secondary school system — ownership, enrollment, teachers, facilities and trends.",
  alternates: { canonical: "/education-data/demographics" },
  openGraph: {
    title: "Senior Secondary School Demographics | NSSEC",
    description: "Demographic profile of Nigeria's senior secondary school system.",
    url: "https://nssec.gov.ng/education-data/demographics",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Senior Secondary School Demographics | NSSEC" },
};

export default function DemographicsPage() {
  return (
    <>
      <Seo {...metadata} />
      <DemographicsOverview />
    </>
  );
}
