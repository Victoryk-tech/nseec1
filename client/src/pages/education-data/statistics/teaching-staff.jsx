import Seo from "@/components/shared/Seo";
import { TeachingStaff } from "@/components/landingpages/education-data/statistics";

const metadata = {
  title: "Teaching Staff | Digest of Statistics | NSSEC",
  description: "Comprehensive overview of teaching personnel across Nigeria's senior secondary schools.",
  alternates: { canonical: "/education-data/statistics/teaching-staff" },
  openGraph: {
    title: "Teaching Staff | NSSEC",
    description: "Overview of teaching personnel across Nigeria's senior secondary schools.",
    url: "https://nssec.gov.ng/education-data/statistics/teaching-staff",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Teaching Staff | NSSEC" },
};

export default function TeachingStaffPage() {
  return (
    <>
      <Seo {...metadata} />
      <TeachingStaff />
    </>
  );
}
