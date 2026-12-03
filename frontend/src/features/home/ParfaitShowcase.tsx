import { Check } from 'lucide-react';
import Image from 'next/image';

import { Reveal } from '@/components/motion/Reveal';
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { PARFAIT_COLLECTION, PARFAITS, type Parfait } from '@/content/products';
import { cn, formatNaira } from '@/lib/utils/format';
import { buildProductOrderLink } from '@/lib/utils/whatsapp';

export function ParfaitShowcase() {
  return (
    <section
      id="parfaits"
      className="relative scroll-mt-24 overflow-hidden bg-cream-50 px-[6%] pt-32 pb-24 sm:pt-40 sm:pb-32"
    >
      <div className="pointer-events-none absolute -top-40 right-[-10%] size-[40rem] rounded-full bg-gold-200/50 blur-[120px]" />
      <div className="relative mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            tone="light"
            eyebrow={PARFAIT_COLLECTION.title}
            title={
              <>
                Indulge in layers{' '}
                <span className="font-script font-bold tracking-normal whitespace-nowrap text-berry-500">
                  of goodness!
                </span>
              </>
            }
          />
          <Reveal delay={0.15}>
            <ul className="flex flex-wrap gap-2 lg:max-w-sm lg:justify-end">
              {PARFAIT_COLLECTION.qualities.map((quality) => (
                <li
                  key={quality}
                  className="inline-flex items-center gap-2 rounded-full border border-berry-500/15 bg-white px-4 py-2 text-sm font-semibold text-berry-900"
                >
                  <Check className="size-4 text-gold-600" strokeWidth={3} />
                  {quality}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:gap-8">
          {PARFAITS.map((parfait, index) => (
            <Reveal key={parfait.slug} delay={index * 0.15}>
              <ParfaitCard parfait={parfait} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ParfaitCard({ parfait }: { parfait: Parfait }) {
  const isFruit = parfait.accent === 'fruit';
  const priceLabel = formatNaira(parfait.priceNaira);

  return (
    <article
      className={cn(
        'group relative isolate flex h-full min-h-[30rem] overflow-hidden rounded-[2rem] p-7 sm:min-h-[34rem] sm:rounded-[2.5rem] sm:p-10',
        isFruit ? 'bg-berry-500 text-cream-50' : 'bg-berry-950 text-cream-50',
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'absolute -right-[20%] -bottom-[25%] -z-10 size-[85%] rounded-full blur-3xl transition-transform duration-[1.6s] ease-(--ease-silk) group-hover:scale-110',
          isFruit ? 'bg-gold-300/45' : 'bg-berry-500/60',
        )}
      />
      <div
        aria-hidden="true"
        className="absolute top-1/2 right-[8%] -z-10 aspect-square w-[55%] -translate-y-1/2 rounded-full border border-cream-50/20"
      />

      <div className="relative z-10 flex max-w-[55%] flex-col">
        <p className="text-xs font-bold tracking-[0.3em] text-gold-200 uppercase">
          {isFruit ? 'Creamy & Fruity' : 'Fresh & Delicious'}
        </p>
        <h3 className="mt-4 font-display text-4xl leading-none font-extrabold tracking-[-0.04em] sm:text-5xl">
          {parfait.name}
        </h3>
        <p className="mt-6 font-display text-5xl font-extrabold text-gold-300 sm:text-6xl">
          {priceLabel}
        </p>
        <p className="mt-3 text-sm text-cream-100/75">Perfect for any occasion</p>

        <a
          href={buildProductOrderLink(parfait.name, priceLabel)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex w-fit items-center gap-2.5 rounded-full bg-cream-50 px-5 py-3 text-sm font-bold text-berry-950 transition-all duration-500 ease-(--ease-silk) hover:bg-gold-200 active:scale-95"
        >
          <WhatsAppIcon className="size-4 text-berry-600" />
          Order this
        </a>
      </div>

      <div className="absolute right-[2%] bottom-[-4%] w-[48%] transition-transform duration-[1.4s] ease-(--ease-silk) group-hover:-translate-y-4 group-hover:rotate-[-3deg] sm:right-[5%]">
        <Image
          src={parfait.image}
          alt={parfait.name}
          width={parfait.imageWidth}
          height={parfait.imageHeight}
          sizes="(min-width: 1024px) 300px, 45vw"
          className="h-auto w-full drop-shadow-[0_35px_35px_rgb(0_0_0/0.45)]"
        />
      </div>
    </article>
  );
}
