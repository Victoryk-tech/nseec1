import Seo from "@/components/shared/Seo";
import { SafetySecurity } from "@/components/landingpages/education-data/statistics";

const metadata = {
  title: "Safety & Security | Digest of Statistics | NSSEC",
  description: "Implementation of the Safe School Initiative across Nigeria's senior secondary schools.",
  alternates: { canonical: "/education-data/statistics/safety-security" },
  openGraph: {
    title: "Safety & Security | NSSEC",
    description: "Safe School Initiative implementation status across senior secondary schools.",
    url: "https://nssec.gov.ng/education-data/statistics/safety-security",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Safety & Security | NSSEC" },
};

export default function SafetySecurityPage() {
  return (
    <>
      <Seo {...metadata} />
      <SafetySecurity />
    </>
  );
}
