import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import { ChartCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { facilities } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function Facilities() {
  return (
    <StatPageLayout
      title="Facilities & Infrastructure"
      subtitle="Functional status of science labs, ICT facilities, libraries, fencing, and WASH provisions."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
        { label: "Facilities & Infrastructure", path: "/education-data/demographics/facilities" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <ChartCard title="Facility Availability by Category" description="Percentage of schools with each facility fully functional" height={360}>
        <BarChart data={facilities} layout="vertical" margin={{ left: 40 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
          <YAxis type="category" dataKey="name" width={180} tick={{ fontSize: 12 }} />
          <Tooltip formatter={(v) => `${v}%`} />
          <Bar dataKey="percentage" fill="#24c2c2" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ChartCard>
    </StatPageLayout>
  );
}
