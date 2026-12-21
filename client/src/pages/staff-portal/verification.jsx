import Seo from "@/components/shared/Seo";
import { getAuthLayout } from "@/components/auth/layout/AuthLayout";
import VerifyIdentityPage from "@/components/auth/verification/VerifyIdentityPage";

const metadata = {
  title: "Verify Identity | NSSEC Staff",
  robots: { index: false, follow: false },
};

export default function StaffVerifyPage() {
  return (
    <>
      <Seo {...metadata} />
      <VerifyIdentityPage />
    </>
  );
}

StaffVerifyPage.getLayout = getAuthLayout;
