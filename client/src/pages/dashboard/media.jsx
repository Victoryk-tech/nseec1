import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import MediaPage from "@/components/dashboard/media/MediaPage";

const metadata = { title: "Media — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <MediaPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
