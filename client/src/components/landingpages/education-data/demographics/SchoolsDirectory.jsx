import { Database, BookOpen, Download } from "lucide-react";
import Schools from "./Schools";
import { SectionCard, StatPageLayout } from "@/components/landingpages/education-data/ui";
import { dataCollectionMechanisms, dataUseCases } from "@/lib/data/education-data";
import { DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

const KEY_COMPONENTS = [
  { label: "School Name", desc: "As officially registered" },
  { label: "Location", desc: "State, LGA, town/community" },
  { label: "Type", desc: "Boys, Girls, or Co-educational" },
  { label: "Ownership", desc: "Federal, State, or Private" },
  { label: "Status", desc: "Operational, Closed, Under Renovation" },
  { label: "EMIS Code", desc: "For data tracking" },
  { label: "Contact Info", desc: "Principal, phone/email" },
  { label: "Affiliation", desc: "WAEC/NECO examination center" },
];

const DATA_SOURCES = [
  "NSSEC Senior Secondary Education Data Bank",
  "State Ministries of Education",
  "Universal Basic Education Commission (UBEC)",
  "Federal Ministry of Education (FME) annual statistics",
  "WAEC & NECO examination centers list",
];

export default function SchoolsDirectory() {
  return (
    <StatPageLayout
      title="Comprehensive List of Senior Secondary Schools in Nigeria"
      subtitle="Complete database of senior secondary schools across Nigeria with detailed location, ownership, and operational status information."
      breadcrumb={[
        { label: "Education Data", path: "/education-data" },
        { label: "Demographics", path: "/education-data/demographics" },
        { label: "Schools Directory", path: "/education-data/demographics/schools-directory" },
      ]}
      navItems={DEMOGRAPHICS_NAV_ITEMS}
    >
      <Schools />

      <SectionCard icon={Database} title="Key Components of the Full List">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {KEY_COMPONENTS.map((c) => (
            <div key={c.label} className="flex items-start gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full bg-[#24c2c2] mt-2 flex-shrink-0" />
              <span className="text-sm text-gray-600"><strong className="text-gray-800">{c.label}</strong> — {c.desc}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <SectionCard icon={BookOpen} title="Data Sources">
          <div className="space-y-3">
            {DATA_SOURCES.map((source) => (
              <div key={source} className="flex items-center gap-2.5 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full bg-[#24c2c2] flex-shrink-0" />
                {source}
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard icon={Download} title="Accessing the Full Dataset">
          <p className="text-sm text-gray-500 mb-4">
            For planning, monitoring, or development purposes, NSSEC can provide the complete digital dataset via:
          </p>
          <div className="space-y-3">
            {[
              { strong: "Excel or CSV files", rest: "upon official request" },
              { strong: "Interactive dashboards", rest: "via NSSEC's EMIS portal (where available)" },
              { strong: "Regional/state-level PDFs", rest: "for administrative or research use" },
            ].map((item) => (
              <div key={item.strong} className="flex items-center gap-2.5 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full bg-[#24c2c2] flex-shrink-0" />
                <span><strong className="text-gray-800">{item.strong}</strong> {item.rest}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <SectionCard icon={Database} title="Data Collection Mechanism">
          <div className="space-y-3">
            {dataCollectionMechanisms.map((m) => (
              <div key={m} className="flex items-center gap-2.5 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full bg-[#24c2c2] flex-shrink-0" />
                {m}
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard icon={BookOpen} title="Use of Demographic Data">
          <div className="space-y-3">
            {dataUseCases.map((u) => (
              <div key={u} className="flex items-center gap-2.5 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full bg-[#24c2c2] flex-shrink-0" />
                {u}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </StatPageLayout>
  );
}
