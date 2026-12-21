import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import RouteGuard from "@/components/dashboard/ui/RouteGuard";
import TaxonomyPage from "@/components/dashboard/taxonomy/TaxonomyPage";

export default function Page() {
  return (
    <>
      <Seo title="Categories & Tags | NSSEC Dashboard" noindex />
      <RouteGuard requiredRole="editor">
        <TaxonomyPage />
      </RouteGuard>
    </>
  );
}

Page.getLayout = getDashboardLayout;
