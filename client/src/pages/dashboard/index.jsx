import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import DashboardHome from "@/components/dashboard/home/DashboardHome";

const metadata = {
  title: "Dashboard | NSSEC",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <>
      <Seo {...metadata} />
      <DashboardHome />
    </>
  );
}

DashboardPage.getLayout = getDashboardLayout;
