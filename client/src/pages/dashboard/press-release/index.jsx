import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import PostsManager from "@/components/dashboard/posts/PostsManager";

export default function Page() {
  return (
    <>
      <Seo title="Press Releases | NSSEC Dashboard" noindex />
      <PostsManager type="press-release" />
    </>
  );
}

Page.getLayout = getDashboardLayout;
