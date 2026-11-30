import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import MandESubmissionsPage from "@/components/dashboard/mande/MandESubmissionsPage";

const metadata = {
  title: "M&E Submissions — NSSEC Dashboard",
  robots: { index: false },
};

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <MandESubmissionsPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
