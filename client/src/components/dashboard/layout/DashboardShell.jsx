import { useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import DashboardLayout from "./DashboardLayout";
import { PageLoader } from "../ui/DashLoader";
import NotificationToasts from "../notifications/NotificationToasts";

/**
 * Auth-guarded shell for every /dashboard page. Because pages share this
 * component through `getLayout`, it stays mounted while navigating between
 * dashboard pages — the sidebar, session check and notification polling
 * are not re-run on each click.
 */
export default function DashboardShell({ children }) {
  const { user, isInitialized, fetchMe } = useAuthStore();
  const { startPolling, stopPolling } = useNotificationStore();
  const router = useRouter();

  useEffect(() => {
    if (!isInitialized) fetchMe();
  }, [isInitialized]);

  useEffect(() => {
    if (isInitialized && !user) {
      router.push("/staff-portal/login");
    }
  }, [user, isInitialized]);

  useEffect(() => {
    if (isInitialized && user) {
      startPolling();
      return () => stopPolling();
    }
  }, [isInitialized, user]);

  return (
    <>
      {/* Fallback while auth resolves; each page's <Seo> overrides it (same keys). */}
      <Head>
        <title key="title">Dashboard | NSSEC</title>
        <meta key="robots" name="robots" content="noindex, nofollow" />
      </Head>
      {!isInitialized || !user ? (
        <PageLoader />
      ) : (
        <>
          <NotificationToasts />
          <DashboardLayout>{children}</DashboardLayout>
        </>
      )}
    </>
  );
}

export const getDashboardLayout = (page) => <DashboardShell>{page}</DashboardShell>;
