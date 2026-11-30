import Seo from "@/components/shared/Seo";
import { getAuthLayout } from "@/components/auth/layout/AuthLayout";
import ChangePasswordPage from "@/components/auth/change-password/ChangePasswordPage";

const metadata = {
  title: "Set Password — NSSEC Staff",
  robots: { index: false, follow: false },
};

export default function StaffChangePasswordPage() {
  return (
    <>
      <Seo {...metadata} />
      <ChangePasswordPage />
    </>
  );
}

StaffChangePasswordPage.getLayout = getAuthLayout;
