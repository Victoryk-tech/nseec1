import Seo from "@/components/shared/Seo";
import { Enrollment } from "@/components/landingpages/education-data/demographics";

const metadata = {
  title: "Student Enrollment | Demographics | NSSEC",
  description: "Enrollment by class level, gender distribution, and special demographic categories.",
  alternates: { canonical: "/education-data/demographics/enrollment" },
  openGraph: {
    title: "Student Enrollment Demographics | NSSEC",
    description: "Enrollment by class level, gender distribution, and special demographic categories.",
    url: "https://nssec.gov.ng/education-data/demographics/enrollment",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Student Enrollment Demographics | NSSEC" },
};

export default function EnrollmentPage() {
  return (
    <>
      <Seo {...metadata} />
      <Enrollment />
    </>
  );
}
