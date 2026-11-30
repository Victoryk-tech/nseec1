import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { TrendingUp, Target, Award } from "lucide-react";
import { ChartCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { enrollmentTrend } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

export default function TrendsAnalysis() {
  return (
    <StatPageLayout
      title="Trends & Future Analysis"
      subtitle="Educational growth patterns and strategic insights for Nigeria's senior secondary education system."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
        { label: "Trends & Analysis", path: "/education-data/statistics/trends-analysis" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <ChartCard title="Enrollment Growth Trajectory" height={380}>
        <LineChart data={enrollmentTrend}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
          <YAxis />
          <Tooltip formatter={(value) => value.toLocaleString()} />
          <Legend />
          <Line type="monotone" dataKey="enrollment" stroke="#24c2c2" strokeWidth={3} name="Total Enrollment" dot={{ r: 5 }} />
        </LineChart>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SectionCard>
          <div className="text-center mb-4">
            <TrendingUp className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
            <h3 className="text-base font-bold text-emerald-700">Positive Growth</h3>
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between text-sm"><span>School Growth</span><span className="font-bold text-emerald-600">+14%</span></div>
            <div className="flex justify-between text-sm"><span>Enrollment Growth</span><span className="font-bold text-emerald-600">+12.5%</span></div>
            <div className="flex justify-between text-sm"><span>Private School Share</span><span className="font-bold text-emerald-600">74%</span></div>
          </div>
        </SectionCard>

        <SectionCard>
          <div className="text-center mb-4">
            <Target className="w-10 h-10 mx-auto mb-2 text-amber-500" />
            <h3 className="text-base font-bold text-amber-700">Areas for Improvement</h3>
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between text-sm"><span>Dropout Rate</span><span className="font-bold text-amber-600">0.89%</span></div>
            <div className="flex justify-between text-sm"><span>Unfenced Schools</span><span className="font-bold text-amber-600">59%</span></div>
            <div className="flex justify-between text-sm"><span>CCTV Coverage</span><span className="font-bold text-amber-600">1.5%</span></div>
          </div>
        </SectionCard>

        <SectionCard>
          <div className="text-center mb-4">
            <Award className="w-10 h-10 mx-auto mb-2 text-[#24c2c2]" />
            <h3 className="text-base font-bold text-[#24c2c2]">Excellence Indicators</h3>
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between text-sm"><span>Teacher Certification</span><span className="font-bold text-[#24c2c2]">80%</span></div>
            <div className="flex justify-between text-sm"><span>Gender Parity</span><span className="font-bold text-[#24c2c2]">97%</span></div>
            <div className="flex justify-between text-sm"><span>Age Appropriateness</span><span className="font-bold text-[#24c2c2]">72%</span></div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Strategic Recommendations">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h4 className="font-semibold mb-3 text-emerald-700 text-sm">Strengths to Build Upon</h4>
            <ul className="space-y-2">
              {[
                "Strong enrollment growth indicates increasing access to education",
                "High teacher certification rate demonstrates quality focus",
                "Near-perfect gender parity in enrollment",
                "Private sector participation driving expansion",
              ].map((text) => (
                <li key={text} className="flex items-start gap-2 text-sm text-gray-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-red-700 text-sm">Priority Areas for Action</h4>
            <ul className="space-y-2">
              {[
                "Massive infrastructure gaps require urgent investment",
                "School security needs comprehensive upgrading",
                "Special needs education severely under-resourced",
                "Technology integration in education is minimal",
              ].map((text) => (
                <li key={text} className="flex items-start gap-2 text-sm text-gray-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-2 flex-shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>
    </StatPageLayout>
  );
}
