import { StatCard, SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { infrastructure } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

const LABELS = {
  classrooms: "Classrooms",
  libraries: "Libraries",
  physicsLabs: "Physics Labs",
  chemistryLabs: "Chemistry Labs",
  biologyLabs: "Biology Labs",
  ictLabs: "ICT Labs",
  workshops: "Workshops",
};

export default function Infrastructure() {
  const { classrooms } = infrastructure;

  return (
    <StatPageLayout
      title="Educational Infrastructure"
      subtitle="Status of physical facilities and learning resources across senior secondary schools."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Digest of Statistics", path: "/education-data/statistics" },
        { label: "Infrastructure", path: "/education-data/statistics/infrastructure" },
      ]}
      navItems={STATISTICS_NAV_ITEMS}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <StatCard label="Available Classrooms" value={classrooms.available} subtitle="Ready for use" color="#10b981" />
        <StatCard label="Need Repair" value={classrooms.needRepair} subtitle="Classrooms requiring maintenance" color="#f59e0b" />
        <StatCard label="Not Available" value={classrooms.notAvailable} subtitle="Classrooms needed" color="#ef4444" />
      </div>

      <SectionCard title="Infrastructure Status by Category">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {Object.entries(infrastructure).map(([key, values]) => (
            <div key={key} className="space-y-3">
              <h4 className="font-playfair font-bold text-lg text-[#24c2c2]">{LABELS[key] || key}</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <span className="text-green-900 text-sm">Available</span>
                  <span className="font-bold text-green-700">{values.available.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                  <span className="text-orange-900 text-sm">Need Repair</span>
                  <span className="font-bold text-orange-700">{values.needRepair.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <span className="text-red-900 text-sm">Not Available</span>
                  <span className="font-bold text-red-700">{values.notAvailable.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </StatPageLayout>
  );
}
