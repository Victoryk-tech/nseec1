import Seo from "@/components/shared/Seo";
import { BlogProvider } from "@/context/BlogContext";
import { SchoolsDirectory } from "@/components/landingpages/education-data/demographics";

const metadata = {
  title: "Schools Directory | Demographics | NSSEC",
  description: "Comprehensive, searchable list of senior secondary schools across Nigeria with location, ownership, and status.",
  alternates: { canonical: "/education-data/demographics/schools-directory" },
  openGraph: {
    title: "Comprehensive List of SSS in Nigeria | NSSEC",
    description: "Searchable directory of senior secondary schools across Nigeria.",
    url: "https://nssec.gov.ng/education-data/demographics/schools-directory",
    siteName: "NSSEC",
    locale: "en_NG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Comprehensive List of SSS in Nigeria | NSSEC" },
};

export default function SchoolsDirectoryPage() {
  return (
    <>
      <Seo {...metadata} />
      {/* Scoped here: the provider loads every school, so only this page should pay for it. */}
      <BlogProvider>
        <SchoolsDirectory />
      </BlogProvider>
    </>
  );
}
