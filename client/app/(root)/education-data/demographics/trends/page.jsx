import { Trends } from "@/components/education-data/demographics";

export const metadata = {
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
  return <Trends />;
}
