import AboutHero from "@/components/landingpages/shared/AboutHero";
import SubTabsNav from "./SubTabsNav";

/**
 * Shared page shell for every Digest of Statistics / Demographics sub-page:
 * hero + sticky sibling sub-nav + a consistently-padded content column.
 * Keeps each individual sub-page file focused on its own data/charts only.
 */
export default function StatPageLayout({ title, subtitle, breadcrumb, navItems, children }) {
  return (
    <>
      <AboutHero title={title} subtitle={subtitle} breadcrumb={breadcrumb} />
      <SubTabsNav items={navItems} />
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 space-y-8">
        {children}
      </div>
    </>
  );
}
