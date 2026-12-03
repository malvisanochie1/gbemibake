import { ExtraTreatsSection } from '@/features/home/ExtraTreatsSection';
import { HeroSection } from '@/features/home/HeroSection';
import { MarqueeBand } from '@/features/home/MarqueeBand';
import { ParfaitShowcase } from '@/features/home/ParfaitShowcase';
import { PromoSection } from '@/features/home/PromoSection';
import { RangeShowcase } from '@/features/home/RangeShowcase';
import { OrderSection } from '@/features/order/OrderSection';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <MarqueeBand />
      <ParfaitShowcase />
      <RangeShowcase />
      <PromoSection />
      <ExtraTreatsSection />
      <OrderSection />
    </>
  );
}
