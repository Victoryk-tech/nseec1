import Seo from "@/components/shared/Seo";
import { TeachersStaff } from "@/components/landingpages/education-data/demographics";

const metadata = {
  title: "Teachers & Staff | Demographics | NSSEC",
  description: "Qualification levels and gender breakdown of the senior secondary teaching workforce.",
  alternates: { canonical: "/education-data/demographics/teachers-staff" },
  openGraph: {
    title: "Teachers & Staff Demographics | NSSEC",
    description: "Qualification levels and gender breakdown of the senior secondary teaching workforce.",
    url: "https://nssec.gov.ng/education-data/demographics/teachers-staff",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Teachers & Staff Demographics | NSSEC" },
};

export default function TeachersStaffPage() {
  return (
    <>
      <Seo {...metadata} />
      <TeachersStaff />
    </>
  );
}
