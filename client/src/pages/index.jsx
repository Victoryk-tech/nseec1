import Seo from "@/components/shared/Seo";
import HomePage from "@/components/landingpages/homepage/HomePage";
import { SITE } from "@/lib/seo/config";

export default function Home() {
  return (
    <>
      <Seo
        title={SITE.defaultTitle}
        description={SITE.description}
        keywords={SITE.keywords}
        alternates={{ canonical: "/" }}
        openGraph={{
          title: "NSSEC - National Senior Secondary Education Commission",
          description: "Regulatory body overseeing and standardizing senior secondary education in Nigeria",
        }}
        twitter={{
          title: "NSSEC - National Senior Secondary Education Commission",
          description: "Regulatory body overseeing senior secondary education in Nigeria",
        }}
      />
      <div className="bg-white">
        <HomePage />
      </div>
    </>
  );
}
