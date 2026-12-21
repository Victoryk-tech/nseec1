import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import RouteGuard from "@/components/dashboard/ui/RouteGuard";
import PostEditor from "@/components/dashboard/posts/PostEditor";

export default function Page() {
  return (
    <>
      <Seo title="New News Article | NSSEC Dashboard" noindex />
      <RouteGuard requiredRole="editor">
        <PostEditor type="news" />
      </RouteGuard>
    </>
  );
}

Page.getLayout = getDashboardLayout;
