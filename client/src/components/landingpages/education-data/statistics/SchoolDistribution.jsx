import { PieChart, Pie, Cell, Tooltip, BarChart, Bar, CartesianGrid, XAxis, YAxis, Legend } from "recharts";
import { ChartCard, SectionCard, DataTable, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { schoolTypes, geoPoliticalZones, topStatesBySchools } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function SchoolDistribution() {
  return (
    <StatPageLayout
      title="School Distribution Analysis"
      subtitle="Distribution of senior secondary schools by ownership type, geo-political zone, and state."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
        { label: "School Distribution", path: "/education-data/statistics/school-distribution" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <ChartCard title="Schools by Type" height={300}>
          <PieChart>
            <Pie
              data={schoolTypes}
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, percentage }) => `${name}: ${percentage}%`}
              dataKey="value"
            >
              {schoolTypes.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => value.toLocaleString()} />
          </PieChart>
        </ChartCard>

        <SectionCard title="School Type Statistics">
          <div className="space-y-3">
            {schoolTypes.map((type) => (
              <div key={type.name} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: type.color }} />
                  <span className="font-medium text-sm text-gray-700">{type.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold block" style={{ color: type.color }}>{type.value.toLocaleString()}</span>
                  <span className="text-xs text-gray-400">{type.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <ChartCard title="Geographic Distribution" description="Schools and students by geo-political zone" height={400}>
        <BarChart data={geoPoliticalZones}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="zone" angle={-45} textAnchor="end" height={100} tick={{ fontSize: 12 }} />
          <YAxis />
          <Tooltip formatter={(value) => value.toLocaleString()} />
          <Legend />
          <Bar dataKey="schools" fill="#24c2c2" name="Number of Schools" radius={[6, 6, 0, 0]} />
          <Bar dataKey="learners" fill="#66d9d9" name="Number of Students" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartCard>

      <DataTable
        caption="Top 5 States by School Count"
        columns={[
          { key: "rank", label: "Rank" },
          { key: "state", label: "State", emphasize: true },
          { key: "schools", label: "Schools", render: (v) => <span className="font-bold text-[#24c2c2]">{v.toLocaleString()}</span> },
          { key: "learners", label: "Students", render: (v) => v.toLocaleString() },
        ]}
        rows={topStatesBySchools.map((s, i) => ({ ...s, rank: `#${i + 1}`, _key: s.state }))}
      />
    </StatPageLayout>
  );
}
