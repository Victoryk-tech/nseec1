import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { Users } from "lucide-react";
import { StatCard, ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { overview, ageDistribution } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function StudentEnrollment() {
  const malePct = ((overview.maleLearners / overview.totalLearners) * 100).toFixed(2);
  const femalePct = ((overview.femaleLearners / overview.totalLearners) * 100).toFixed(2);
  const appropriateAgePct = (
    ((ageDistribution[1].learners + ageDistribution[2].learners + ageDistribution[3].learners) / overview.totalLearners) *
    100
  ).toFixed(0);

  return (
    <StatPageLayout
      title="Student Enrollment Analysis"
      subtitle="Comprehensive view of student demographics and enrollment patterns nationwide."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
        { label: "Student Enrollment", path: "/education-data/statistics/student-enrollment" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <StatCard icon={Users} label="Total Enrollment" value={overview.totalLearners} subtitle="All levels combined" />
        <StatCard icon={Users} label="Male Students" value={overview.maleLearners} subtitle={`${malePct}% of total`} />
        <StatCard icon={Users} label="Female Students" value={overview.femaleLearners} subtitle={`${femalePct}% of total`} />
      </div>

      <ChartCard title="Age Distribution of Students" height={380}>
        <BarChart data={ageDistribution}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="age" tick={{ fontSize: 12 }} />
          <YAxis />
          <Tooltip formatter={(value) => value.toLocaleString()} />
          <Legend />
          <Bar dataKey="learners" fill="#24c2c2" name="Number of Students" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        <SectionCard title="Enrollment Insights">
          <div className="space-y-3">
            <div className="p-4 bg-blue-50 rounded-xl">
              <h4 className="font-semibold text-blue-900 text-sm mb-1">Gender Parity</h4>
              <p className="text-sm text-blue-700">Near-perfect gender balance with male enrollment at {malePct}% and female at {femalePct}%.</p>
            </div>
            <div className="p-4 bg-green-50 rounded-xl">
              <h4 className="font-semibold text-green-900 text-sm mb-1">Age Appropriateness</h4>
              <p className="text-sm text-green-700">{appropriateAgePct}% of students are in the appropriate age range of 15–17 years.</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Special Needs">
          <div className="space-y-3">
            <div className="flex justify-between items-center p-4 bg-purple-50 rounded-xl">
              <span className="font-medium text-purple-900 text-sm">Students with Disabilities</span>
              <span className="font-bold text-purple-700">{overview.learnersWithDisabilities.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-red-50 rounded-xl">
              <span className="font-medium text-red-900 text-sm">Total Dropouts</span>
              <span className="font-bold text-red-700">{overview.dropouts.toLocaleString()}</span>
            </div>
          </div>
        </SectionCard>
      </div>
    </StatPageLayout>
  );
}
