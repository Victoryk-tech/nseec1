import Seo from "@/components/shared/Seo";
import AboutPage from "@/components/landingpages/about/AboutPage";

const title = "About NSSEC | National Senior Secondary Education Commission";
const description =
  "Learn about the National Senior Secondary Education Commission (NSSEC), our mission, vision, and commitment to transforming senior secondary education in Nigeria. Discover our history, leadership, and strategic objectives.";

export default function About() {
  return (
    <>
      <Seo
        title={title}
        description={description}
        keywords={["About NSSEC", "NSSEC Mission", "NSSEC Vision", "Education Commission Nigeria", "NSSEC Leadership", "Education Regulation", "Nigerian Education System"]}
        alternates={{ canonical: "/about" }}
        openGraph={{ title, description, siteName: "NSSEC | National Senior Secondary Education Commission" }}
        twitter={{ title, description }}
      />
      <div className="flex flex-col items-center justify-center">
        <AboutPage />
      </div>
    </>
  );
}
