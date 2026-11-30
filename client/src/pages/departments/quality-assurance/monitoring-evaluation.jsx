import Seo from "@/components/shared/Seo";
import MonitoringEvaluationPage from "@/components/landingpages/departments/monitoring-evaluation/MonitoringEvaluationPage";
import { SITE_URL } from "@/lib/seo/config";

const PAGE_URL = `${SITE_URL}/departments/quality-assurance/monitoring-evaluation`;

const metadata = {
  title: "M&E Form — School Monitoring & Evaluation | NSSEC Education Quality Assurance",
  description:
    "Submit the NSSEC Instrument for Monitoring and Evaluation of Schools. Fill the form online or download the blank form, complete it offline, and upload the PDF.",
  keywords: [
    "NSSEC monitoring evaluation",
    "school M&E form",
    "Nigeria secondary school inspection",
    "NSSEC quality assurance",
    "school evaluation instrument",
    "DEQA NSSEC",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "School Monitoring & Evaluation Form | NSSEC Education Quality Assurance",
    description: "Submit the NSSEC Instrument for Monitoring and Evaluation of Schools online or as a PDF upload.",
    url: PAGE_URL,
    images: [{ url: "/nssec.jpeg", width: 1200, height: 630, alt: "NSSEC M&E Form" }],
  },
  twitter: {
    title: "School M&E Form | NSSEC Education Quality Assurance",
    description: "Submit the NSSEC Instrument for Monitoring and Evaluation of Schools.",
  },
  jsonLd: {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "NSSEC School Monitoring & Evaluation Form",
    description: "Online submission form for the NSSEC Instrument for Monitoring and Evaluation of Schools",
    url: PAGE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
  },
};

export default function MonitoringEvaluationRoute() {
  return (
    <>
      <Seo {...metadata} />
      <MonitoringEvaluationPage />
    </>
  );
}
