import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import RouteGuard from "@/components/dashboard/ui/RouteGuard";
import SchoolsPage from "@/components/dashboard/schools/SchoolsPage";

export default function Page() {
  return (
    <>
      <Seo title="Schools | NSSEC Dashboard" noindex />
      <RouteGuard requiredRole="editor">
        <SchoolsPage />
      </RouteGuard>
    </>
  );
}

Page.getLayout = getDashboardLayout;
