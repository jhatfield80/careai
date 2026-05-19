/*
 * ClinicAI by Hatty — Home Page
 * Design: "Surgical Precision" — Dark Industrial Brutalism
 * Colors: Obsidian bg, electric cyan (#00D4FF) + acid green (#00FF88)
 * Fonts: Space Grotesk (display), DM Sans (body), JetBrains Mono (data)
 */

import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import RoiSection from "@/components/RoiSection";
import WhatItReplacesSection from "@/components/WhatItReplacesSection";
import ModulesSection from "@/components/ModulesSection";
import PipelineSection from "@/components/PipelineSection";
import AgentsSection from "@/components/AgentsSection";
import IntegrationsSection from "@/components/IntegrationsSection";
import SecuritySection from "@/components/SecuritySection";
import WhoIsItForSection from "@/components/WhoIsItForSection";
import ImplementationSection from "@/components/ImplementationSection";
import CtaSection from "@/components/CtaSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen" style={{ background: '#080C14', color: '#E8EDF5' }}>
      <Navbar />
      <HeroSection />
      <RoiSection />
      <WhatItReplacesSection />
      <ModulesSection />
      <PipelineSection />
      <AgentsSection />
      <IntegrationsSection />
      <SecuritySection />
      <WhoIsItForSection />
      <ImplementationSection />
      <CtaSection />
      <Footer />
    </div>
  );
}
