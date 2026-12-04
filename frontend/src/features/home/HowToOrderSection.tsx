import { ShoppingBag } from 'lucide-react';

import { Reveal } from '@/components/motion/Reveal';
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SITE } from '@/config/site';
import { ORDER_STEPS } from '@/content/extras';
import { WhatsAppQrCode } from '@/features/home/WhatsAppQrCode';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

export function HowToOrderSection() {
  return (
    <section
      id="order"
      className="grain relative scroll-mt-24 overflow-hidden bg-berry-950 px-[6%] py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 size-[45vmax] rounded-full bg-berry-600/25 blur-[140px]"
      />
      <div className="relative mx-auto grid max-w-7xl gap-14 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <SectionHeading
            eyebrow="Place your order now!"
            title={
              <>
                Three steps to <span className="text-gold-sheen">bigger smiles.</span>
              </>
            }
          />
          <ol className="mt-12 space-y-4">
            {ORDER_STEPS.map((step, index) => (
              <Reveal
                as="li"
                key={step.title}
                delay={index * 0.1}
                className="flex gap-5 rounded-3xl border border-cream-50/10 p-5 transition-colors duration-700 hover:border-gold-300/40 hover:bg-cream-50/3 sm:p-6"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold-300 font-display text-lg font-extrabold text-berry-950">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold text-cream-50">{step.title}</h3>
                  <p className="mt-1 text-cream-100/65">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={0.2}>
            <ButtonLink
              href="/order"
              className="mt-8"
              icon={<ShoppingBag className="relative size-5" />}
            >
              Build your order
            </ButtonLink>
          </Reveal>
        </div>

        <Reveal delay={0.2}>
          <div className="relative mx-auto max-w-sm rounded-[2.5rem] bg-cream-50 p-8 text-center shadow-[0_50px_100px_-40px_rgb(229_9_20/0.6)] sm:p-10">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-berry-500 px-5 py-2 text-xs font-extrabold tracking-[0.25em] text-cream-50 uppercase">
              Scan to chat
            </div>
            <WhatsAppQrCode />
            <p className="mt-6 text-sm font-semibold text-berry-900/70">or message us directly</p>
            <a
              href={buildWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block font-display text-3xl font-extrabold tracking-tight text-berry-950"
            >
              {SITE.phoneDisplay}
            </a>
            <ButtonLink
              href={buildWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              variant="berry"
              className="mt-6 w-full"
              icon={<WhatsAppIcon className="relative size-5" />}
            >
              Open WhatsApp
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
