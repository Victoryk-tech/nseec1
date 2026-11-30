import Seo from "@/components/shared/Seo";
import { getDashboardLayout } from "@/components/dashboard/layout/DashboardShell";
import ContactsPage from "@/components/dashboard/contacts/ContactsPage";

const metadata = { title: "Contacts — NSSEC Dashboard", robots: { index: false } };

export default function Page() {
  return (
    <>
      <Seo {...metadata} />
      <ContactsPage />
    </>
  );
}

Page.getLayout = getDashboardLayout;
