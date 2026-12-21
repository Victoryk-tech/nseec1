import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CroppedLogo, logoBox } from "@/components/landingpages/shared/PartnerLogo";

function LogoCard({ logo, hidden = false }) {
  const box = logoBox(logo);
  return (
    <li
      aria-hidden={hidden || undefined}
      className="shrink-0 mr-4 sm:mr-5 w-[176px] sm:w-[204px] h-[96px] sm:h-[108px] rounded-2xl bg-white ring-1 ring-gray-200/70 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex items-center justify-center transition-all duration-300 hover:-translate-y-0.5 hover:ring-[#24c2c2]/40 hover:shadow-[0_10px_24px_-10px_rgba(8,44,44,0.25)]"
      title={logo.name}
    >
      <CroppedLogo logo={logo} sizes="170px" loading="eager" decorative={hidden} style={{ width: box.width, height: box.height }} />
    </li>
  );
}

/** Compact homepage strip: an endlessly scrolling row of partner logos. */
export default function Partners({ logos = [] }) {
  if (!logos.length) return null;
  // Scroll speed stays constant however many logos there are.
  const duration = `${Math.max(24, logos.length * 4.5)}s`;

  return (
    <section aria-labelledby="home-partners" className="py-12 sm:py-14 bg-gradient-to-b from-white via-[#f6fbfb] to-white">
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#24c2c2] uppercase tracking-[0.18em] mb-2">Our Partners</p>
            <h2 id="home-partners" className="text-xl sm:text-2xl font-bold text-gray-900">
              Working together for better senior secondary schools
            </h2>
          </div>
          <Link
            href="/about/development-partners"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#168888] hover:text-[#0e4f6b] transition-colors"
          >
            View all partners
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      <div className="partners-marquee relative overflow-hidden py-2" style={{ "--partners-duration": duration }}>
        <ul className="partners-track flex w-max" aria-label="Partner organisations">
          {logos.map((logo) => (
            <LogoCard key={logo.src} logo={logo} />
          ))}
          {/* Second copy makes the loop seamless; hidden from screen readers. */}
          {logos.map((logo) => (
            <LogoCard key={`dup-${logo.src}`} logo={logo} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}
