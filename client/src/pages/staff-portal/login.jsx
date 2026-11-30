import Seo from "@/components/shared/Seo";
import { getAuthLayout } from "@/components/auth/layout/AuthLayout";
import LoginPage from "@/components/auth/login/LoginPage";

const metadata = {
  title: "Staff Login — NSSEC",
  robots: { index: false, follow: false },
};

export default function StaffLoginPage() {
  return (
    <>
      <Seo {...metadata} />
      <LoginPage />
    </>
  );
}

StaffLoginPage.getLayout = getAuthLayout;
