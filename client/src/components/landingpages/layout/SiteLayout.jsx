import Head from "next/head";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { organizationSchema, websiteSchema } from "@/lib/seo/structuredData";

const siteSchema = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [organizationSchema(), websiteSchema()],
});

/**
 * Default layout for every public (landing) page: navigation, footer and the
 * site-wide Organization/WebSite structured data. Applied automatically by
 * _app unless a page sets its own `getLayout`.
 */
export default function SiteLayout({ children }) {
  return (
    <>
      <Head>
        <script key="site-jsonld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteSchema }} />
      </Head>
      <Navbar />
      {/* Not <main>: many page components render their own <main> landmark. */}
      <div id="main-content" className="flex-1 bg-white">
        {children}
      </div>
      <Footer />
    </>
  );
}

export const getSiteLayout = (page) => <SiteLayout>{page}</SiteLayout>;
