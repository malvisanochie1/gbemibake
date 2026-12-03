import { Gift, PenLine, Users, type LucideIcon } from 'lucide-react';

import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { EXTRA_TREATS, EXTRA_TREATS_HEADING, type ExtraTreat } from '@/content/extras';

const ICONS: Record<ExtraTreat['id'], LucideIcon> = {
  note: PenLine,
  surprise: Gift,
  referral: Users,
};

export function ExtraTreatsSection() {
  return (
    <section className="relative overflow-hidden bg-cream-50 px-[6%] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          tone="light"
          align="center"
          eyebrow="With every order"
          title={
            <>
              {EXTRA_TREATS_HEADING.replace(' for you!', '')}{' '}
              <span className="font-script font-bold tracking-normal text-berry-500">for you!</span>
            </>
          }
        />

        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {EXTRA_TREATS.map((treat, index) => {
            const Icon = ICONS[treat.id];
            return (
              <Reveal key={treat.id} delay={index * 0.12}>
                <article className="group relative h-full overflow-hidden rounded-[2rem] border border-berry-500/10 bg-white p-8 shadow-[0_30px_60px_-40px_rgb(92_3_10/0.45)] transition-all duration-700 ease-(--ease-silk) hover:-translate-y-2 hover:shadow-[0_40px_70px_-35px_rgb(229_9_20/0.45)]">
                  <span className="absolute top-6 right-7 font-display text-6xl font-extrabold text-berry-500/[0.07]">
                    0{index + 1}
                  </span>
                  <span className="grid size-14 place-items-center rounded-2xl bg-berry-500 text-cream-50 shadow-[0_15px_30px_-12px_rgb(229_9_20/0.8)] transition-transform duration-700 ease-(--ease-silk) group-hover:rotate-[-8deg]">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-8 font-display text-2xl font-extrabold tracking-[-0.02em] text-berry-950">
                    {treat.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-berry-900/75">{treat.body}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
