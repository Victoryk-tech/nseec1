import { School, Users, GraduationCap, BarChart3 } from "lucide-react";
import { StatCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { overview } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function DemographicsOverview() {
  const studentTeacherRatio = Math.round(overview.totalLearners / overview.totalTeachers);

  return (
    <StatPageLayout
      title="Senior Secondary School Demographics"
      subtitle="Understanding the demographic profile of Nigeria's senior secondary school system is crucial for effective planning, policy implementation, resource allocation, and performance monitoring. NSSEC maintains a Senior Secondary Education Data Bank for this purpose."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard icon={School} label="Total SSS Schools" value={overview.totalSchools} />
        <StatCard icon={Users} label="Total Enrollment" value={overview.totalLearners} />
        <StatCard icon={GraduationCap} label="SSS Teachers" value={overview.totalTeachers} subtitle="Public schools only" />
        <StatCard icon={BarChart3} label="Student-Teacher Ratio" value={`${studentTeacherRatio}:1`} />
      </div>

      <SectionCard title="About This Data Bank">
        <p className="text-sm text-gray-600 leading-relaxed mb-4">
          The figures across this section are drawn from NSSEC's Senior Secondary Education Data Bank —
          an annual school census combined with the Education Management Information System (EMIS),
          State Education Boards, and field verification exercises. Use the tabs above to explore ownership
          structure, enrollment demographics, teacher qualifications, facilities, enrollment trends, and the
          full national schools directory.
        </p>
      </SectionCard>
    </StatPageLayout>
  );
}
