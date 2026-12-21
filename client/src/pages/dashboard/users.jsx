import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import UsersPage from "@/components/dashboard/users/UsersPage";

const metadata = { title: "Users | NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <UsersPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
