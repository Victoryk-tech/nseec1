import Seo from "@/components/shared/Seo";
import { ProjectPage } from "@/components/landingpages/constituency-projects/ConstituencyProjectsPage";

const title = "Constituency Projects | National Senior Secondary Education Commission";
const description =
  "Explore the comprehensive programs and initiatives by the National Senior Secondary Education Commission (NSSEC). Discover our educational projects, training initiatives, and development schemes for senior secondary education in Nigeria.";

export default function ConstituencyProjectsRoute() {
  return (
    <>
      <Seo
        title={title}
        description={description}
        keywords={["NSSEC Programs", "Education Projects Nigeria", "Secondary Education Initiatives", "NSSEC Training", "Educational Development", "School Programs", "NSSEC Initiatives"]}
        alternates={{ canonical: "/constituency-projects" }}
        openGraph={{ title, description }}
        twitter={{ title, description }}
      />
      <ProjectPage />
    </>
  );
}
