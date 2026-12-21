import { useRouter } from "next/router";
import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import RouteGuard from "@/components/dashboard/ui/RouteGuard";
import PostEditor from "@/components/dashboard/posts/PostEditor";

export default function Page() {
  const { query, isReady } = useRouter();
  return (
    <>
      <Seo title="Edit Press Release | NSSEC Dashboard" noindex />
      <RouteGuard requiredRole="editor">
        {isReady && <PostEditor key={query.id} type="press-release" postId={String(query.id)} />}
      </RouteGuard>
    </>
  );
}

Page.getLayout = getDashboardLayout;
