import { Sparkle } from 'lucide-react';

import { Marquee } from '@/components/motion/Marquee';
import { PARFAITS, RANGE } from '@/content/products';

const ITEMS = [
  ...PARFAITS.map((parfait) => parfait.name),
  ...RANGE.map((category) => category.name),
];

export function MarqueeBand() {
  return (
    <div className="overflow-x-clip">
      <div className="relative z-10 -my-6 -rotate-2 bg-berry-500 py-5 shadow-[0_30px_60px_-30px_rgb(229_9_20/0.9)] sm:-my-8 sm:py-6">
        <Marquee
          items={ITEMS}
          className="overflow-hidden font-display text-2xl font-extrabold tracking-tight text-cream-50 uppercase sm:text-4xl"
          separator={
            <Sparkle aria-hidden="true" className="size-5 fill-gold-300 text-gold-300 sm:size-7" />
          }
        />
      </div>
    </div>
  );
}
