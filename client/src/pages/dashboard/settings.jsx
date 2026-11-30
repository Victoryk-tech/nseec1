import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import SettingsPage from "@/components/dashboard/settings/SettingsPage";

const metadata = { title: "Settings — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <SettingsPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
