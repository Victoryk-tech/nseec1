import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import PressReleasePage from "@/components/dashboard/press-release/PressReleasePage";

const metadata = { title: "Press Release — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <PressReleasePage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
