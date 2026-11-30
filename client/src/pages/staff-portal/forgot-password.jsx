import Seo from "@/components/shared/Seo";
import { getAuthLayout } from "@/components/auth/layout/AuthLayout";
import ForgotPasswordPage from "@/components/auth/forgot-password/ForgotPasswordPage";

const metadata = {
  title: "Forgot Password — NSSEC Staff",
  robots: { index: false, follow: false },
};

export default function StaffForgotPage() {
  return (
    <>
      <Seo {...metadata} />
      <ForgotPasswordPage />
    </>
  );
}

StaffForgotPage.getLayout = getAuthLayout;
