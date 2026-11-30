import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from "recharts";
import { GraduationCap, Award, UserCheck, Users } from "lucide-react";
import { StatCard, ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { overview, teacherSubjects } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function TeachingStaff() {
  const certificationRate = ((overview.certifiedTeachers / overview.totalTeachers) * 100).toFixed(0);

  return (
    <StatPageLayout
      title="Teaching Staff Analysis"
      subtitle="Comprehensive overview of teaching personnel across Nigeria's senior secondary schools."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
        { label: "Teaching Staff", path: "/education-data/statistics/teaching-staff" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard icon={GraduationCap} label="Total Teachers" value={overview.totalTeachers} subtitle="Public schools only" />
        <StatCard icon={Award} label="TRCN Certified" value={overview.certifiedTeachers} subtitle={`${certificationRate}% of all teachers`} color="#10b981" />
        <StatCard icon={UserCheck} label="Special Needs Teachers" value={overview.specialNeedsTeachers} subtitle="Nationwide deployment" />
        <StatCard icon={Users} label="Non-Teaching Staff" value={overview.nonTeachingStaff} subtitle="Support personnel" />
      </div>

      <ChartCard title="Teacher Distribution by Top Subjects" height={380}>
        <BarChart data={teacherSubjects}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
          <YAxis />
          <Tooltip formatter={(value) => value.toLocaleString()} />
          <Legend />
          <Bar dataKey="male" stackId="a" fill="#24c2c2" name="Male" radius={[0, 0, 0, 0]} />
          <Bar dataKey="female" stackId="a" fill="#66d9d9" name="Female" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        <ChartCard title="Certification Status" height={260}>
          <PieChart>
            <Pie
              data={[
                { name: "TRCN Certified", value: overview.certifiedTeachers },
                { name: "Not Certified", value: overview.totalTeachers - overview.certifiedTeachers },
              ]}
              cx="50%"
              cy="50%"
              outerRadius={80}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
              dataKey="value"
            >
              <Cell fill="#10b981" />
              <Cell fill="#f59e0b" />
            </Pie>
            <Tooltip formatter={(value) => value.toLocaleString()} />
          </PieChart>
        </ChartCard>

        <SectionCard title="Key Teaching Insights">
          <div className="space-y-3">
            <div className="p-4 bg-green-50 rounded-xl">
              <h4 className="font-semibold text-green-900 text-sm mb-1">High Certification Rate</h4>
              <p className="text-sm text-green-700">{certificationRate}% of teachers are TRCN certified, indicating strong professional standards.</p>
            </div>
            <div className="p-4 bg-orange-50 rounded-xl">
              <h4 className="font-semibold text-orange-900 text-sm mb-1">Special Needs Gap</h4>
              <p className="text-sm text-orange-700">
                Only {overview.specialNeedsTeachers.toLocaleString()} special needs teachers for {overview.learnersWithDisabilities.toLocaleString()} students with disabilities.
              </p>
            </div>
            <div className="p-4 bg-blue-50 rounded-xl">
              <h4 className="font-semibold text-blue-900 text-sm mb-1">Subject Balance</h4>
              <p className="text-sm text-blue-700">English and Mathematics have the highest teacher numbers, showing priority focus.</p>
            </div>
          </div>
        </SectionCard>
      </div>
    </StatPageLayout>
  );
}
