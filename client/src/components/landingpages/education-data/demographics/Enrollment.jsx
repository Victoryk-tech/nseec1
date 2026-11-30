import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { enrollmentByClass, genderParity, specialDemographics } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function Enrollment() {
  return (
    <StatPageLayout
      title="Student Enrollment Demographics"
      subtitle="Enrollment by class level, gender distribution, and special demographic categories."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
        { label: "Student Enrollment", path: "/education-data/demographics/enrollment" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <ChartCard title="Enrollment by Class Level" height={320}>
        <BarChart data={enrollmentByClass}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="level" />
          <YAxis />
          <Tooltip formatter={(value, name) => (name === "percentage" ? `${value}%` : value.toLocaleString())} />
          <Legend />
          <Bar dataKey="learners" fill="#24c2c2" name="Learners" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        <SectionCard title="Gender Distribution">
          <div className="space-y-3">
            <div className="flex justify-between items-center p-4 bg-blue-50 rounded-xl">
              <span className="font-medium text-blue-900 text-sm">Male</span>
              <span className="font-bold text-blue-700">{genderParity.malePercentage}%</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-pink-50 rounded-xl">
              <span className="font-medium text-pink-900 text-sm">Female</span>
              <span className="font-bold text-pink-700">{genderParity.femalePercentage}%</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-purple-50 rounded-xl">
              <span className="font-medium text-purple-900 text-sm">Gender Parity Index</span>
              <span className="font-bold text-purple-700">{genderParity.gpi}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Special Demographics">
          <div className="space-y-3">
            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-700 text-sm">Students with Disabilities</span>
              <span className="font-bold text-gray-900">{specialDemographics.learnersWithDisabilities.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-700 text-sm">Displaced Students</span>
              <span className="font-bold text-gray-900">{specialDemographics.displacedStudents.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
              <span className="font-medium text-gray-700 text-sm">Orphaned & Vulnerable Children</span>
              <span className="font-bold text-gray-900">{specialDemographics.ovc.toLocaleString()}</span>
            </div>
          </div>
        </SectionCard>
      </div>
    </StatPageLayout>
  );
}
