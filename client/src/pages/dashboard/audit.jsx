import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import AuditPage from "@/components/dashboard/audit/AuditPage";
import RouteGuard from "@/components/dashboard/ui/RouteGuard";

const metadata = { title: "Audit Log — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <RouteGuard requiredRole="superAdmin" exact>
        <AuditPage />
      </RouteGuard>
    </>
  );
}

Page.getLayout = getDashboardLayout;
