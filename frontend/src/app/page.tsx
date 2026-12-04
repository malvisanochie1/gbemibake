import { ExtraTreatsSection } from '@/features/home/ExtraTreatsSection';
import { HeroSection } from '@/features/home/HeroSection';
import { MarqueeBand } from '@/features/home/MarqueeBand';
import { ParfaitShowcase } from '@/features/home/ParfaitShowcase';
import { PromoSection } from '@/features/home/PromoSection';
import { RangeShowcase } from '@/features/home/RangeShowcase';
import { HowToOrderSection } from '@/features/home/HowToOrderSection';
import { IntroCurtain } from '@/components/layout/IntroCurtain';
import { BakeryStructuredData } from '@/components/seo/BakeryStructuredData';

export default function HomePage() {
  return (
    <>
      <BakeryStructuredData />
      <IntroCurtain />
      <HeroSection />
      <MarqueeBand />
      <ParfaitShowcase />
      <RangeShowcase />
      <PromoSection />
      <ExtraTreatsSection />
      <HowToOrderSection />
    </>
  );
}
