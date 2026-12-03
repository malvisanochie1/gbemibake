import { CalendarDays } from 'lucide-react';

import { Reveal } from '@/components/motion/Reveal';
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { PROMO } from '@/config/site';
import { PromoCountdownTiles } from '@/features/promo/PromoCountdownTiles';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

export function PromoSection() {
  return (
    <section
      id="promo"
      className="relative scroll-mt-24 overflow-hidden bg-berry-500 px-[6%] py-24 sm:py-32"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="motion-aurora absolute -top-1/3 -left-1/4 size-[60vmax] rounded-full bg-berry-700/70 blur-[120px]" />
        <div className="motion-aurora absolute -right-1/4 -bottom-1/3 size-[50vmax] rounded-full bg-gold-400/30 blur-[120px] [animation-delay:-6s]" />
        <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[42vw] leading-none font-extrabold tracking-[-0.08em] whitespace-nowrap text-transparent select-none [-webkit-text-stroke:1px_rgb(255_250_244/0.14)]">
          {PROMO.discountPercent}%
        </p>
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <p className="font-script text-3xl text-gold-200 sm:text-4xl">{PROMO.headline}</p>
          <h2 className="mt-3 font-display text-[clamp(2.6rem,7vw,5.4rem)] leading-[0.92] font-extrabold tracking-[-0.045em] text-cream-50">
            {PROMO.title}
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-cream-100/85">
            {PROMO.message} {PROMO.slogan}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-3 rounded-full bg-berry-950/30 px-5 py-3 text-sm font-bold text-cream-50">
              <CalendarDays className="size-5 text-gold-300" />
              {PROMO.datesLabel}
            </span>
            <span className="rounded-full bg-gold-300 px-5 py-3 text-sm font-extrabold tracking-wider text-berry-950 uppercase">
              {PROMO.discountPercent}% off · {PROMO.durationLabel}
            </span>
          </div>
        </Reveal>

        <Reveal
          delay={0.2}
          className="rounded-[2rem] bg-berry-950/25 p-6 glass sm:rounded-[2.5rem] sm:p-10"
        >
          <PromoCountdownTiles />
          <ButtonLink
            href={buildWhatsAppLink(`Hello GbemiBakes, I'd like to order with the ${PROMO.title}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 w-full"
            icon={<WhatsAppIcon className="relative size-5" />}
          >
            Claim {PROMO.discountPercent}% off on WhatsApp
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
