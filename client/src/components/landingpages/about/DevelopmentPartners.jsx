import { motion } from "framer-motion";
import { Globe, BookOpen, Users2, Handshake, ArrowRight, Mail } from "lucide-react";
import AboutHero from "@/components/landingpages/shared/AboutHero";
import PartnerLogo from "@/components/landingpages/shared/PartnerLogo";

const PARTNERSHIP_AREAS = [
  {
    icon: BookOpen,
    title: "Curriculum Development",
    description:
      "Partnering with research institutions and international agencies to develop responsive, globally competitive curriculum for Nigerian senior secondary schools.",
  },
  {
    icon: Users2,
    title: "Teacher Capacity Building",
    description:
      "Collaborating with educational institutions and development partners on teacher professional development and pedagogical skills enhancement.",
  },
  {
    icon: Globe,
    title: "International Relations",
    description:
      "Fostering international partnerships to align Nigeria's senior secondary education with global best practices and competitive standards.",
  },
  {
    icon: Handshake,
    title: "Infrastructure Development",
    description:
      "Working with development partners to provide funding and expertise for the construction, rehabilitation, and equipping of school facilities.",
  },
];

const PartnerTile = ({ logo, index }) => (
  <motion.li
    initial={{ opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-30px" }}
    transition={{ duration: 0.4, delay: Math.min(index, 10) * 0.05 }}
    className="w-[calc(50%-8px)] sm:w-[calc(33.333%-13.34px)] lg:w-[calc(25%-15px)]"
  >
    <div
      title={logo.name}
      className="group relative aspect-[3/2] rounded-2xl bg-white ring-1 ring-gray-200/70 shadow-[0_1px_3px_rgba(16,24,40,0.05)] transition-all duration-300 hover:-translate-y-1 hover:ring-[#24c2c2]/45 hover:shadow-[0_18px_40px_-18px_rgba(8,44,44,0.35)]"
    >
      {/* soft teal glow on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(36,194,194,0.08),transparent_60%)]"
      />
      <PartnerLogo logo={logo} priority={index < 4} sizes="(max-width: 640px) 40vw, (max-width: 1024px) 28vw, 220px" />
    </div>
  </motion.li>
);

const DevelopmentPartners = ({ partners = [] }) => (
  <main>
    <AboutHero
      title="Development Partners"
      subtitle="Collaborating with national and international organisations to advance quality senior secondary education across Nigeria."
      breadcrumb={[
        { label: "About", path: "/about" },
        { label: "Development Partners" },
      ]}
    />

    {/* Intro */}
    <section className="py-16 sm:py-20 bg-white">
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <span className="inline-block text-xs font-semibold text-[#24c2c2] uppercase tracking-widest mb-3">
              Partnerships
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-5">
              Collaboration for Impact
            </h2>
            <p className="text-gray-600 text-base leading-relaxed mb-4">
              NSSEC is mandated under the NSSEC Act 2023 to collaborate with donor agencies and Development Partners on matters relating to senior secondary education. These partnerships expand the Commission&apos;s capacity and reach.
            </p>
            <p className="text-gray-600 text-base leading-relaxed">
              Through strategic alliances with multilateral agencies, bilateral partners, civil society organisations, and research institutions, NSSEC co-creates solutions that improve learning outcomes for millions of Nigerian secondary school students.
            </p>
          </motion.div>
        </div>
      </div>
    </section>

    {/* Partner logos grid */}
    <section aria-labelledby="partner-logos" className="py-16 sm:py-20 bg-gray-50/60">
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <span className="inline-block text-xs font-semibold text-[#24c2c2] uppercase tracking-widest mb-3">
            Our Partners
          </span>
          <h2 id="partner-logos" className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Partner Organisations
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto text-sm">
            Government agencies, international organisations and innovators working with NSSEC on quality, access and innovation in senior secondary education.
          </p>
        </motion.div>

        <ul className="max-w-6xl mx-auto flex flex-wrap justify-center gap-4 sm:gap-5" aria-label="Partner organisations">
          {partners.map((logo, i) => (
            <PartnerTile key={logo.src} logo={logo} index={i} />
          ))}
        </ul>
      </div>
    </section>

    {/* Partnership areas */}
    <section aria-labelledby="partnership-areas" className="py-16 sm:py-20 bg-white">
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <span className="inline-block text-xs font-semibold text-[#24c2c2] uppercase tracking-widest mb-3">
            Collaboration Areas
          </span>
          <h2 id="partnership-areas" className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Areas of Partnership
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {PARTNERSHIP_AREAS.map(({ icon: Icon, title, description }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.42, delay: i * 0.08 }}
              whileHover={{ y: -4, boxShadow: "0 16px 34px rgba(0,0,0,0.07)" }}
              className="bg-white rounded-2xl p-7 border border-gray-100 shadow-sm flex gap-5 transition-shadow duration-300"
            >
              <div className="shrink-0 bg-[#24c2c2]/10 w-12 h-12 rounded-xl flex items-center justify-center">
                <Icon className="h-5 w-5 text-[#24c2c2]" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* CTA banner */}
    <section className="py-16 bg-gradient-to-br from-[#24c2c2] to-[#168888]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center text-white">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
        >
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Partner with NSSEC</h2>
          <p className="text-white/80 text-base mb-8 leading-relaxed">
            Join us in transforming senior secondary education in Nigeria. Contact us to explore partnership opportunities that create lasting impact.
          </p>
          <a
            href="mailto:admin@nssec.gov.ng"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-[#24c2c2] font-semibold rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-200"
          >
            <Mail className="h-4 w-4" />
            admin@nssec.gov.ng
            <ArrowRight className="h-4 w-4" />
          </a>
        </motion.div>
      </div>
    </section>
  </main>
);

export default DevelopmentPartners;
