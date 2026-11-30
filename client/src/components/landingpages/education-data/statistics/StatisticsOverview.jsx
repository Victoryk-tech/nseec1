import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { School, Users, GraduationCap, Award } from "lucide-react";
import { StatCard, ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { overview } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function StatisticsOverview() {
  const dropoutRate = ((overview.dropouts / overview.totalLearners) * 100).toFixed(2);
  const certificationRate = ((overview.certifiedTeachers / overview.totalTeachers) * 100).toFixed(0);

  return (
    <StatPageLayout
      title="National Education Overview"
      subtitle="Comprehensive statistics of Nigeria's senior secondary education system, drawn from NSSEC's Senior Secondary Education Data Bank."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard icon={School} label="Total Schools" value={overview.totalSchools} subtitle="Across 36 states + FCT" trend="+14%" />
        <StatCard icon={Users} label="Total Students" value={overview.totalLearners} subtitle="All categories included" trend="+12.5%" />
        <StatCard icon={GraduationCap} label="Teaching Staff" value={overview.totalTeachers} subtitle="Public schools only" />
        <StatCard icon={Award} label="TRCN Certified" value={overview.certifiedTeachers} subtitle={`${certificationRate}% of all teachers`} color="#10b981" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <ChartCard title="Student Gender Distribution" height={300}>
          <PieChart>
            <Pie
              data={[
                { name: "Male", value: overview.maleLearners },
                { name: "Female", value: overview.femaleLearners },
              ]}
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
              dataKey="value"
            >
              <Cell fill="#24c2c2" />
              <Cell fill="#66d9d9" />
            </Pie>
            <Tooltip formatter={(value) => value.toLocaleString()} />
          </PieChart>
        </ChartCard>

        <SectionCard title="Critical Indicators">
          <div className="space-y-3">
            <div className="flex justify-between items-center p-4 bg-blue-50 rounded-xl">
              <span className="font-medium text-blue-900 text-sm">Students with Disabilities</span>
              <span className="font-bold text-blue-700">{overview.learnersWithDisabilities.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-orange-50 rounded-xl">
              <span className="font-medium text-orange-900 text-sm">Dropout Rate</span>
              <span className="font-bold text-orange-700">{dropoutRate}%</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-green-50 rounded-xl">
              <span className="font-medium text-green-900 text-sm">Teacher Certification Rate</span>
              <span className="font-bold text-green-700">{certificationRate}%</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-purple-50 rounded-xl">
              <span className="font-medium text-purple-900 text-sm">Gender Parity Index</span>
              <span className="font-bold text-purple-700">0.97</span>
            </div>
          </div>
        </SectionCard>
      </div>
    </StatPageLayout>
  );
}
