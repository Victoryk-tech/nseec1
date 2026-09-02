import { StudentEnrollment } from "@/components/education-data/statistics";

export const metadata = {
  title: "Student Enrollment | Digest of Statistics | NSSEC",
  description: "Comprehensive view of student demographics and enrollment patterns in Nigeria's senior secondary schools.",
  alternates: { canonical: "/education-data/statistics/student-enrollment" },
  openGraph: {
    title: "Student Enrollment | NSSEC",
    description: "Student demographics and enrollment patterns in Nigeria's senior secondary schools.",
    url: "https://nssec.gov.ng/education-data/statistics/student-enrollment",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Student Enrollment | NSSEC" },
};

export default function StudentEnrollmentPage() {
  return <StudentEnrollment />;
}
