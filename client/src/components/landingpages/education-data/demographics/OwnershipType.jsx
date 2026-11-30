import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { ownershipType } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function OwnershipType() {
  return (
    <StatPageLayout
      title="School Ownership & Type"
      subtitle="Ownership structure, urban/rural spread, and state-level distribution of senior secondary schools."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
        { label: "Ownership & Type", path: "/education-data/demographics/ownership-type" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <ChartCard title="Ownership Structure" height={280}>
          <PieChart>
            <Pie
              data={[
                { name: "Public", value: ownershipType.public },
                { name: "Private", value: ownershipType.private },
                { name: "Technical & Vocational", value: ownershipType.technicalVocational },
                { name: "Special Needs", value: ownershipType.specialNeeds },
              ]}
              cx="50%"
              cy="50%"
              outerRadius={95}
              label={({ name, value }) => `${name}: ${value}%`}
              dataKey="value"
            >
              <Cell fill="#24c2c2" />
              <Cell fill="#1a9999" />
              <Cell fill="#127070" />
              <Cell fill="#0d5050" />
            </Pie>
            <Tooltip formatter={(v) => `${v}%`} />
          </PieChart>
        </ChartCard>

        <ChartCard title="Urban vs. Rural Spread" height={280}>
          <PieChart>
            <Pie
              data={[
                { name: "Urban", value: ownershipType.urban },
                { name: "Rural", value: ownershipType.rural },
              ]}
              cx="50%"
              cy="50%"
              outerRadius={95}
              label={({ name, value }) => `${name}: ${value}%`}
              dataKey="value"
            >
              <Cell fill="#24c2c2" />
              <Cell fill="#66d9d9" />
            </Pie>
            <Tooltip formatter={(v) => `${v}%`} />
          </PieChart>
        </ChartCard>
      </div>

      <SectionCard title="State Distribution">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-green-50 rounded-xl">
            <h4 className="font-semibold text-green-900 text-sm mb-2">Highest School Count</h4>
            <p className="text-sm text-green-700">{ownershipType.highestStates.join(", ")}</p>
          </div>
          <div className="p-4 bg-orange-50 rounded-xl">
            <h4 className="font-semibold text-orange-900 text-sm mb-2">Lowest School Count</h4>
            <p className="text-sm text-orange-700">{ownershipType.lowestStates.join(", ")}</p>
          </div>
        </div>
      </SectionCard>
    </StatPageLayout>
  );
}
