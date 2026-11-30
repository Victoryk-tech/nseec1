import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import NssecNewsPage from "@/components/dashboard/nssec-news/NssecNewsPage";

const metadata = { title: "NSSEC News — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <NssecNewsPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
