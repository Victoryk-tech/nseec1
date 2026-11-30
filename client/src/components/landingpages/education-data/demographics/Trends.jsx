import { SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { enrollmentTrendsAndChallenges } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function Trends() {
  const t = enrollmentTrendsAndChallenges;

  return (
    <StatPageLayout
      title="Enrollment Trends & Challenges"
      subtitle="Growth trajectory, transition rates, and the leading causes of student dropout."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
        { label: "Enrollment Trends", path: "/education-data/demographics/trends" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center shadow-sm">
          <p className="text-2xl font-extrabold text-[#24c2c2] mb-1">+{t.annualGrowthRate}%</p>
          <p className="text-xs text-gray-500">Annual Growth Rate (5yr avg)</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center shadow-sm">
          <p className="text-2xl font-extrabold text-[#24c2c2] mb-1">{t.dropoutRate}%</p>
          <p className="text-xs text-gray-500">Dropout Rate</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center shadow-sm">
          <p className="text-2xl font-extrabold text-[#24c2c2] mb-1">{t.jss3ToSs1Transition}%</p>
          <p className="text-xs text-gray-500">JSS3 to SS1 Transition</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-6 text-center shadow-sm">
          <p className="text-2xl font-extrabold text-[#24c2c2] mb-1">{(t.outOfSchoolYouthEstimate / 1_000_000).toFixed(1)}M</p>
          <p className="text-xs text-gray-500">Out-of-School Youth (est.)</p>
        </div>
      </div>

      <SectionCard title="Main Dropout Reasons">
        <div className="flex flex-wrap gap-2">
          {t.dropoutReasons.map((reason) => (
            <span key={reason} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-full text-sm text-gray-600">
              {reason}
            </span>
          ))}
        </div>
      </SectionCard>
    </StatPageLayout>
  );
}
