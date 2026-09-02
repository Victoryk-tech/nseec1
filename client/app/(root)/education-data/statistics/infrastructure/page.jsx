import { Infrastructure } from "@/components/education-data/statistics";

export const metadata = {
  title: "Infrastructure | Digest of Statistics | NSSEC",
  description: "Status of physical facilities and learning resources across Nigeria's senior secondary schools.",
  alternates: { canonical: "/education-data/statistics/infrastructure" },
  openGraph: {
    title: "Infrastructure | NSSEC",
    description: "Status of physical facilities and learning resources in senior secondary schools.",
    url: "https://nssec.gov.ng/education-data/statistics/infrastructure",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Infrastructure | NSSEC" },
};

export default function InfrastructurePage() {
  return <Infrastructure />;
}
