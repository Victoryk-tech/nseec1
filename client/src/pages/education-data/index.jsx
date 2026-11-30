import Seo from "@/components/shared/Seo";
import EducationData from "@/components/landingpages/education-data/EducationDataPage";

const metadata = {
  title: "Education Data | NSSEC",
  description:
    "National statistics and demographic insight into Nigeria's senior secondary education system — schools, enrollment, teaching staff, infrastructure and safety.",
  keywords: [
    "NSSEC education data",
    "Nigeria senior secondary statistics",
    "school enrollment data Nigeria",
    "NSSEC demographics",
    "education statistics Nigeria",
  ],
  alternates: { canonical: "/education-data" },
  openGraph: {
    title: "Education Data | NSSEC",
    description: "National statistics and demographic insight into Nigeria's senior secondary education system.",
    url: "https://nssec.gov.ng/education-data",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Education Data | NSSEC",
    description: "National statistics and demographic insight into Nigeria's senior secondary education system.",
  },
};

export default function EducationDataPage() {
  return (
    <>
      <Seo {...metadata} />
      <EducationData />
    </>
  );
}
