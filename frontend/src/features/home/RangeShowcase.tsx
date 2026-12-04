import { ArrowUpRight, Sparkle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { RANGE, type RangeCategory } from '@/content/products';
import { cn } from '@/lib/utils/format';

/** Bento layout: wide and tall photo tiles; a typographic tile stands in if a photo is missing. */
const TILE_LAYOUT: Record<string, string> = {
  cakes: 'col-span-2 md:col-start-1 md:row-start-1',
  pies: 'md:col-start-1 md:row-start-2',
  doughnuts: 'row-span-2 md:col-start-3 md:row-start-1',
  snacks: 'row-span-2 md:col-start-4 md:row-start-1',
  more: 'md:col-start-2 md:row-start-2',
};

export function RangeShowcase() {
  return (
    <section id="range" className="grain relative scroll-mt-24 bg-berry-950 px-[6%] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Sweetness for every celebration"
          title={
            <>
              Cakes, pies, doughnuts, <span className="text-gold-sheen">snacks &amp; more.</span>
            </>
          }
        />

        <div className="mt-14 grid grid-flow-dense auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[15rem] sm:gap-4 md:grid-cols-4 lg:gap-5">
          {RANGE.map((category, index) => (
            <Reveal key={category.slug} delay={index * 0.08} className={TILE_LAYOUT[category.slug]}>
              <RangeTile category={category} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function RangeTile({ category }: { category: RangeCategory }) {
  const href = `/order?treat=${category.slug}`;

  if (!category.image) {
    const isPies = category.slug === 'pies';
    return (
      <Link
        href={href}
        className={cn(
          'group relative flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] p-5 transition-transform duration-700 ease-(--ease-silk) active:scale-[0.98] sm:p-6',
          isPies ? 'bg-gold-300 text-berry-950' : 'bg-berry-500 text-cream-50',
        )}
      >
        <Sparkle
          aria-hidden="true"
          className={cn(
            'size-8 transition-transform duration-[1.2s] ease-(--ease-silk) group-hover:rotate-90',
            isPies ? 'fill-berry-500 text-berry-500' : 'fill-gold-300 text-gold-300',
          )}
        />
        <div className="flex items-end justify-between gap-2">
          <h3 className="font-display text-2xl font-extrabold tracking-[-0.03em] whitespace-nowrap sm:text-4xl">
            {category.name}
          </h3>
          <ArrowUpRight className="size-6 shrink-0 transition-transform duration-700 ease-(--ease-silk) group-hover:translate-x-1 group-hover:-translate-y-1" />
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="range-tile group relative block h-full overflow-hidden rounded-[1.75rem] bg-berry-900 active:scale-[0.98]"
    >
      <Image
        src={category.image}
        alt={category.name}
        fill
        sizes="(min-width: 768px) 50vw, 100vw"
        style={category.imagePosition ? { objectPosition: category.imagePosition } : undefined}
        className="object-cover transition-transform duration-[1.6s] ease-(--ease-silk) group-hover:scale-110"
      />
      <div aria-hidden="true" className="range-tile__glow absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-berry-950/90 via-berry-950/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 sm:p-6">
        <h3 className="font-display text-[1.4rem] font-extrabold tracking-[-0.03em] whitespace-nowrap text-cream-50 sm:text-4xl">
          {category.name}
        </h3>
        <span className="hidden size-11 shrink-0 place-items-center rounded-full text-cream-50 glass transition-all duration-700 ease-(--ease-silk) group-hover:bg-gold-300 group-hover:text-berry-950 sm:grid">
          <ArrowUpRight className="size-5" />
        </span>
      </div>
    </Link>
  );
}
