import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import PublicationsPage from "@/components/dashboard/publications/PublicationsPage";

const metadata = { title: "Publications — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <PublicationsPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
