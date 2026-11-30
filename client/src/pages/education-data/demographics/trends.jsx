import Seo from "@/components/shared/Seo";
import { Trends } from "@/components/landingpages/education-data/demographics";

const metadata = {
  title: "Enrollment Trends | Demographics | NSSEC",
  description: "Growth trajectory, transition rates, and the leading causes of student dropout.",
  alternates: { canonical: "/education-data/demographics/trends" },
  openGraph: {
    title: "Enrollment Trends & Challenges | NSSEC",
    description: "Growth trajectory, transition rates, and the leading causes of student dropout.",
    url: "https://nssec.gov.ng/education-data/demographics/trends",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Enrollment Trends & Challenges | NSSEC" },
};

export default function TrendsPage() {
  return (
    <>
      <Seo {...metadata} />
      <Trends />
    </>
  );
}
