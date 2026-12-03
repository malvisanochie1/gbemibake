import { ArrowDownRight, Sparkle } from 'lucide-react';
import Image from 'next/image';
import type { CSSProperties } from 'react';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { PROMO } from '@/config/site';
import { PARFAITS } from '@/content/products';
import { PromoStamp } from '@/features/promo/PromoStamp';
import { formatNaira } from '@/lib/utils/format';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

const PARFAIT_LINE = 'Indulge in layers of goodness.';

const SPARKLES = [
  { top: '18%', left: '8%', delay: '0s', size: 'size-3' },
  { top: '72%', left: '4%', delay: '1.2s', size: 'size-2' },
  { top: '12%', left: '62%', delay: '2.1s', size: 'size-4' },
  { top: '84%', left: '58%', delay: '0.6s', size: 'size-3' },
  { top: '40%', left: '94%', delay: '1.7s', size: 'size-2' },
];

/** Entrance delays (seconds after load) so each piece rises as the curtain parts. */
const stagger = (seconds: number) => ({ '--enter-delay': `${seconds}s` }) as CSSProperties;

export function HeroSection() {
  const [fruit, cake] = PARFAITS;

  return (
    <section className="grain relative isolate min-h-[100svh] overflow-hidden bg-berry-950 pt-24 pb-16 sm:pt-32 lg:pb-24">
      <HeroBackdrop />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-[6%] lg:grid-cols-[1.05fr_1fr] lg:gap-6">
        <div className="relative z-10">
          <p
            style={stagger(1.3)}
            className="hero-rise inline-flex items-center gap-2 rounded-full py-1.5 pr-4 pl-1.5 text-xs font-semibold text-cream-100 glass sm:text-sm"
          >
            <span className="rounded-full bg-berry-500 px-3 py-1 text-[0.7rem] font-bold tracking-wider text-cream-50 uppercase">
              {PROMO.durationLabel}
            </span>
            {PROMO.title}
          </p>

          <h1
            style={stagger(1.42)}
            className="hero-rise mt-6 font-display text-[clamp(2.9rem,9vw,6.6rem)] leading-[0.9] font-extrabold tracking-[-0.045em] text-cream-50"
          >
            Fruit &amp; Cake
            <span className="relative mt-2 block text-gold-sheen font-script text-[1.12em] leading-[0.95] font-bold tracking-normal">
              Parfait
            </span>
          </h1>

          <p
            style={stagger(1.54)}
            className="hero-rise mt-6 max-w-md text-base leading-relaxed text-cream-100/75 sm:text-lg"
          >
            <span className="font-semibold text-cream-50">{PARFAIT_LINE}</span> {PROMO.message}{' '}
            {PROMO.discountPercent}% off, {PROMO.datesLabel}.
          </p>

          <div
            style={stagger(1.66)}
            className="hero-rise mt-8 flex flex-wrap items-center gap-3 sm:mt-9"
          >
            <ButtonLink
              href={buildWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              icon={<WhatsAppIcon className="relative size-5" />}
            >
              Order on WhatsApp
            </ButtonLink>
            <ButtonLink
              href="#parfaits"
              variant="glass"
              icon={<ArrowDownRight className="relative size-5 text-gold-300" />}
            >
              Explore the treats
            </ButtonLink>
          </div>

          <dl
            style={stagger(1.78)}
            className="hero-rise mt-12 hidden gap-8 border-t border-cream-50/10 pt-6 sm:flex"
          >
            {PARFAITS.map((parfait) => (
              <div key={parfait.slug}>
                <dt className="text-xs font-semibold tracking-[0.2em] text-cream-100/55 uppercase">
                  {parfait.name}
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold text-gold-300 sm:text-3xl">
                  {formatNaira(parfait.priceNaira)}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto -mt-4 aspect-square w-full max-w-[22rem] sm:max-w-[34rem] lg:mt-0">
          <div
            style={stagger(1.1)}
            className="hero-bloom absolute inset-[6%] rounded-full border border-gold-300/25"
          >
            <div className="motion-spin absolute inset-[9%] rounded-full border border-dashed border-gold-300/20" />
            <div className="absolute inset-[22%] rounded-full bg-berry-500/55 blur-3xl" />
          </div>

          <div
            style={stagger(1.4)}
            className="hero-slide-left absolute bottom-[8%] left-[6%] w-[41%]"
          >
            <div className="motion-float">
              <Image
                src={fruit.image}
                alt="Fruit Parfait: strawberries, grapes and mango layered with cream"
                width={fruit.imageWidth}
                height={fruit.imageHeight}
                sizes="(min-width: 1024px) 230px, 40vw"
                priority
                className="h-auto w-full drop-shadow-[0_40px_45px_rgb(0_0_0/0.55)]"
              />
            </div>
          </div>

          <div
            style={stagger(1.5)}
            className="hero-slide-right absolute right-[5%] bottom-[4%] w-[45%]"
          >
            <div className="motion-float [animation-delay:-3.5s]">
              <Image
                src={cake.image}
                alt="Cake Parfait: chocolate cake layered with cream and a cherry on top"
                width={cake.imageWidth}
                height={cake.imageHeight}
                sizes="(min-width: 1024px) 250px, 44vw"
                priority
                className="h-auto w-full drop-shadow-[0_40px_45px_rgb(0_0_0/0.55)]"
              />
            </div>
          </div>

          <div
            style={stagger(1.75)}
            className="hero-stamp absolute top-[-2%] right-[-3%] w-[26%] drop-shadow-[0_20px_30px_rgb(0_0_0/0.45)]"
          >
            <PromoStamp />
          </div>
        </div>
      </div>

      {SPARKLES.map((sparkle) => (
        <Sparkle
          key={`${sparkle.top}-${sparkle.left}`}
          aria-hidden="true"
          className={`absolute ${sparkle.size} motion-sparkle fill-gold-300 text-gold-300`}
          style={{ top: sparkle.top, left: sparkle.left, animationDelay: sparkle.delay }}
        />
      ))}
    </section>
  );
}

function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      <div className="motion-aurora absolute -top-[20%] -right-[10%] size-[70vmax] rounded-full bg-berry-600/45 blur-[120px]" />
      <div className="motion-aurora absolute -bottom-[30%] -left-[15%] size-[55vmax] rounded-full bg-berry-800/70 blur-[120px] [animation-delay:-8s]" />
      <div className="motion-aurora absolute top-[30%] left-[35%] size-[22vmax] rounded-full bg-gold-500/15 blur-[100px] [animation-delay:-4s]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgb(255_250_244/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_250_244/0.05)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_center,black_20%,transparent_75%)] bg-size-[72px_72px]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent to-berry-950" />
    </div>
  );
}
