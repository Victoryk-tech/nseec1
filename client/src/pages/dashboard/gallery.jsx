import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import GalleryPage from "@/components/dashboard/gallery/GalleryPage";

const metadata = {
  title: "Gallery | NSSEC Dashboard",
  robots: { index: false },
};

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <GalleryPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
