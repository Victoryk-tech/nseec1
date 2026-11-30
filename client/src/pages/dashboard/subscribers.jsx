import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import SubscribersPage from "@/components/dashboard/subscribers/SubscribersPage";

const metadata = { title: "Subscribers — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <SubscribersPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
