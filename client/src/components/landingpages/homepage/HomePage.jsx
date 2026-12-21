import HeroSection from "./HeroSection";
import MandateStrip from "./MandateStrip";
import AboutSection from "./AboutSection";
import StatsSection from "./StatsSection";
import QuickAccessGrid from "./QuickAccessGrid";
import ProgramsPreview from "./ProgramsPreview";
import CoreFocusSection from "./CoreFocusSection";
import Partners from "./Partners";
import CTASection from "./CTASection";

export default function HomePage({ partners = [] }) {
  return (
    <div className="min-h-screen bg-white">
      <HeroSection />
      <MandateStrip />
      <AboutSection />
      <StatsSection />
      <QuickAccessGrid />
      <ProgramsPreview />
      <CoreFocusSection />
      <Partners logos={partners} />
      <CTASection />
    </div>
  );
}
