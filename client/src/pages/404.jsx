import Seo from "@/components/shared/Seo";
import NotFoundPage from "@/components/landingpages/not-found/NotFoundPage";

export default function Custom404() {
  return (
    <>
      <Seo title="Page Not Found" noindex />
      <NotFoundPage />
    </>
  );
}

Custom404.getLayout = (page) => page;
