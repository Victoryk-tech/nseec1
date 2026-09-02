import { TrendsAnalysis } from "@/components/education-data/statistics";

export const metadata = {
  title: "Trends & Analysis | Digest of Statistics | NSSEC",
  description: "Educational growth patterns and strategic insights for Nigeria's senior secondary education system.",
  alternates: { canonical: "/education-data/statistics/trends-analysis" },
  openGraph: {
    title: "Trends & Analysis | NSSEC",
    description: "Educational growth patterns and strategic insights for Nigeria's senior secondary education system.",
    url: "https://nssec.gov.ng/education-data/statistics/trends-analysis",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Trends & Analysis | NSSEC" },
};

export default function TrendsAnalysisPage() {
  return <TrendsAnalysis />;
}
