import Link from "next/link";
import { motion } from "framer-motion";
import { School, Users, GraduationCap, BarChart3, ArrowRight, ChevronRight } from "lucide-react";
import AboutHero from "@/components/landingpages/shared/AboutHero";
import { StatCard } from "./ui";
import { overview } from "@/lib/data/education-data";
import { STATISTICS_NAV_ITEMS, DEMOGRAPHICS_NAV_ITEMS } from "@/lib/data/education-data-nav";

/**
 * EducationData — the single consolidating component for the whole
 * Education Data section (replaces the old EducationSection.jsx /
 * EducationDataLanding.jsx / Data.jsx trio). This renders the
 * /education-data hub: a headline stat row plus two feature panels
 * (Digest of Statistics, Senior Secondary School Demographics), each
 * previewing its own sub-pages. The actual per-topic content lives in
 * ./statistics/* and ./demographics/* — kept modular rather than crammed
 * into one file.
 */
export default function EducationData() {
  const featurePanels = [
    {
      key: "statistics",
      icon: BarChart3,
      title: "Digest of Statistics",
      description:
        "National figures on schools, enrollment, teaching staff, infrastructure and safety across Nigeria's senior secondary education system.",
      href: "/education-data/statistics",
      items: STATISTICS_NAV_ITEMS.slice(1), // skip "Overview" in the preview list
    },
    {
      key: "demographics",
      icon: GraduationCap,
      title: "Senior Secondary School Demographics",
      description:
        "Ownership structure, enrollment demographics, teacher qualifications and facilities — plus the full national schools directory.",
      href: "/education-data/demographics",
      items: DEMOGRAPHICS_NAV_ITEMS.slice(1),
    },
  ];

  return (
    <>
      <AboutHero
        title="Education Data"
        subtitle="National statistics and demographic insight into Nigeria's senior secondary education system — sourced from NSSEC's Senior Secondary Education Data Bank."
        breadcrumb={[{ label: "Education Data", path: "/education-data" }]}
      />

      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-20">
        {/* Headline stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-16">
          <StatCard icon={School} label="Total Schools" value={overview.totalSchools} subtitle="Across 36 states + FCT" delay={0} />
          <StatCard icon={Users} label="Total Learners" value={overview.totalLearners} subtitle="All categories" delay={0.05} />
          <StatCard icon={GraduationCap} label="Teaching Staff" value={overview.totalTeachers} subtitle="Public schools only" delay={0.1} />
          <StatCard icon={BarChart3} label="TRCN Certified" value={overview.certifiedTeachers} subtitle="55% of all teachers" color="#10b981" delay={0.15} />
        </div>

        {/* Feature panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {featurePanels.map((panel, i) => (
            <motion.div
              key={panel.key}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="flex flex-col bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300"
            >
              <div className="p-7 sm:p-8 border-b border-gray-100">
                <div className="w-12 h-12 rounded-xl bg-[#24c2c2]/10 flex items-center justify-center mb-5">
                  <panel.icon className="w-6 h-6 text-[#24c2c2]" />
                </div>
                <h2 className="font-playfair text-2xl font-bold text-[#0e4f6b] mb-2">{panel.title}</h2>
                <p className="text-sm text-gray-500 leading-relaxed">{panel.description}</p>
              </div>

              <div className="flex-1 p-3">
                {panel.items.map((item) => (
                  <Link
                    key={item.path}
                    href={item.path}
                    className="group flex items-center justify-between px-4 py-3 rounded-xl text-sm text-gray-600 hover:text-[#0e4f6b] hover:bg-[#24c2c2]/5 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      <item.icon className="w-4 h-4 text-[#24c2c2]/70" />
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#24c2c2] group-hover:translate-x-0.5 transition-all" />
                  </Link>
                ))}
              </div>

              <div className="p-5 border-t border-gray-100">
                <Link
                  href={panel.href}
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#24c2c2] hover:text-[#1a9999] transition-colors"
                >
                  View {panel.title} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </>
  );
}
