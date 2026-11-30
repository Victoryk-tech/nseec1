import Seo from "@/components/shared/Seo";
import { Facilities } from "@/components/landingpages/education-data/demographics";

const metadata = {
  title: "Facilities & Infrastructure | Demographics | NSSEC",
  description: "Functional status of science labs, ICT facilities, libraries, fencing, and WASH provisions.",
  alternates: { canonical: "/education-data/demographics/facilities" },
  openGraph: {
    title: "Facilities & Infrastructure | NSSEC",
    description: "Functional status of science labs, ICT facilities, libraries, fencing, and WASH provisions.",
    url: "https://nssec.gov.ng/education-data/demographics/facilities",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Facilities & Infrastructure | NSSEC" },
};

export default function FacilitiesPage() {
  return (
    <>
      <Seo {...metadata} />
      <Facilities />
    </>
  );
}
