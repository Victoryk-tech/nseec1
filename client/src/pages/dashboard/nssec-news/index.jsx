import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import PostsManager from "@/components/dashboard/posts/PostsManager";

export default function Page() {
  return (
    <>
      <Seo title="NSSEC News | NSSEC Dashboard" noindex />
      <PostsManager type="news" />
    </>
  );
}

Page.getLayout = getDashboardLayout;
