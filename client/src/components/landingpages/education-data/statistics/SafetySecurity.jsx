import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { Shield, Building, Users } from "lucide-react";
import { StatCard, ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { safetyMetrics } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function SafetySecurity() {
  const fencedTotal = safetyMetrics.fencedSchools + safetyMetrics.unfencedSchools;
  const unfencedPct = ((safetyMetrics.unfencedSchools / fencedTotal) * 100).toFixed(0);

  return (
    <StatPageLayout
      title="Safety & Security Status"
      subtitle="Implementation of the Safe School Initiative across Nigeria's senior secondary schools."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
        { label: "Safety & Security", path: "/education-data/statistics/safety-security" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard icon={Shield} label="Fenced Schools" value={safetyMetrics.fencedSchools} subtitle="Secured perimeter" color="#10b981" />
        <StatCard icon={Shield} label="Unfenced Schools" value={safetyMetrics.unfencedSchools} subtitle="Require fencing" color="#ef4444" />
        <StatCard icon={Shield} label="CCTV Installed" value={safetyMetrics.cctvSchools} subtitle="Modern surveillance" />
        <StatCard icon={Users} label="Security Personnel" value={safetyMetrics.securityPersonnel} subtitle="Active deployment" color="#8b5cf6" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <ChartCard title="School Fencing Status" height={300}>
          <PieChart>
            <Pie
              data={[
                { name: "Fenced", value: safetyMetrics.fencedSchools },
                { name: "Unfenced", value: safetyMetrics.unfencedSchools },
              ]}
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
              dataKey="value"
            >
              <Cell fill="#10b981" />
              <Cell fill="#ef4444" />
            </Pie>
            <Tooltip formatter={(value) => value.toLocaleString()} />
          </PieChart>
        </ChartCard>

        <SectionCard title="Security Challenges">
          <div className="space-y-3">
            <div className="p-4 bg-red-50 rounded-xl">
              <h4 className="font-semibold text-red-900 text-sm mb-1">Perimeter Security</h4>
              <p className="text-sm text-red-700">{unfencedPct}% of schools lack proper fencing, compromising security.</p>
            </div>
            <div className="p-4 bg-orange-50 rounded-xl">
              <h4 className="font-semibold text-orange-900 text-sm mb-1">Technology Gap</h4>
              <p className="text-sm text-orange-700">Only {safetyMetrics.cctvSchools} schools have CCTV systems installed nationwide.</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-xl">
              <h4 className="font-semibold text-blue-900 text-sm mb-1">Personnel Coverage</h4>
              <p className="text-sm text-blue-700">Security personnel deployment varies significantly across states.</p>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Priority Recommendations">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
            <Shield className="w-10 h-10 mx-auto mb-3 text-[#24c2c2]" />
            <h4 className="font-semibold mb-1.5 text-sm">Perimeter Security</h4>
            <p className="text-xs text-gray-600">Priority fencing programme for {safetyMetrics.unfencedSchools.toLocaleString()} unfenced schools</p>
          </div>
          <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
            <Building className="w-10 h-10 mx-auto mb-3 text-[#24c2c2]" />
            <h4 className="font-semibold mb-1.5 text-sm">Technology Integration</h4>
            <p className="text-xs text-gray-600">Expand CCTV coverage to high-risk areas</p>
          </div>
          <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
            <Users className="w-10 h-10 mx-auto mb-3 text-[#24c2c2]" />
            <h4 className="font-semibold mb-1.5 text-sm">Personnel Training</h4>
            <p className="text-xs text-gray-600">Standardize security protocols nationwide</p>
          </div>
        </div>
      </SectionCard>
    </StatPageLayout>
  );
}
