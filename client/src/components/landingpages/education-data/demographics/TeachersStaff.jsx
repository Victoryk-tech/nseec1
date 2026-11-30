import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { teacherQualifications, teacherGenderBreakdown } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

const QUAL_COLORS = ["#24c2c2", "#1a9999", "#66d9d9"];

export default function TeachersStaff() {
  return (
    <StatPageLayout
      title="Teachers & Staff Demographics"
      subtitle="Qualification levels and gender breakdown of the senior secondary teaching workforce."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
        { label: "Teachers & Staff", path: "/education-data/demographics/teachers-staff" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <ChartCard title="Qualification Levels" height={300}>
          <PieChart>
            <Pie
              data={teacherQualifications.map((q) => ({ name: q.qualification, value: q.percentage }))}
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, value }) => `${name}: ${value}%`}
              dataKey="value"
            >
              {teacherQualifications.map((_, i) => (
                <Cell key={i} fill={QUAL_COLORS[i % QUAL_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => `${v}%`} />
          </PieChart>
        </ChartCard>

        <SectionCard title="Gender Breakdown">
          <div className="space-y-3">
            <div className="flex justify-between items-center p-4 bg-blue-50 rounded-xl">
              <span className="font-medium text-blue-900 text-sm">Male Teachers</span>
              <span className="font-bold text-blue-700">{teacherGenderBreakdown.malePercentage}%</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-pink-50 rounded-xl">
              <span className="font-medium text-pink-900 text-sm">Female Teachers</span>
              <span className="font-bold text-pink-700">{teacherGenderBreakdown.femalePercentage}%</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4 leading-relaxed">
            Qualification levels are estimated from TRCN certification records and state teacher registries
            collected as part of the annual school census.
          </p>
        </SectionCard>
      </div>
    </StatPageLayout>
  );
}
