import Seo from "@/components/shared/Seo";
import { getAuthLayout } from "@/components/auth/layout/AuthLayout";
import ResetPasswordPage from "@/components/auth/reset-password/ResetPasswordPage";

const metadata = { title: "Reset Password — NSSEC Staff Portal", robots: { index: false, follow: false } };

export default function StaffResetPage() {
  return (
    <>
      <Seo {...metadata} />
      <ResetPasswordPage />
    </>
  );
}

StaffResetPage.getLayout = getAuthLayout;
