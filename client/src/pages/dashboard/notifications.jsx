import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import NotificationsPage from "@/components/dashboard/notifications/NotificationsPage";

const metadata = {
  title: "Notifications — NSSEC Dashboard",
  robots: { index: false },
};

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <NotificationsPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
