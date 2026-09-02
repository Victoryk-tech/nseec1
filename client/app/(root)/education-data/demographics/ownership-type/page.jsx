import { OwnershipType } from "@/components/education-data/demographics";

export const metadata = {
  title: "Ownership & Type | Demographics | NSSEC",
  description: "Ownership structure, urban/rural spread, and state-level distribution of senior secondary schools.",
  alternates: { canonical: "/education-data/demographics/ownership-type" },
  openGraph: {
    title: "School Ownership & Type | NSSEC",
    description: "Ownership structure and geographic spread of senior secondary schools.",
    url: "https://nssec.gov.ng/education-data/demographics/ownership-type",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "School Ownership & Type | NSSEC" },
};

export default function OwnershipTypePage() {
  return <OwnershipType />;
}
