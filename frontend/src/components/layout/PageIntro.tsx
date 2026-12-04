import type { ReactNode } from 'react';

interface PageIntroProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
}

/** Dark banner that sits under the header on inner pages. */
export function PageIntro({ eyebrow, title, description }: PageIntroProps) {
  return (
    <section className="grain relative overflow-hidden bg-berry-950 px-[6%] pt-32 pb-14 sm:pt-36 sm:pb-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1/2 -right-1/4 size-[60vmax] rounded-full bg-berry-600/35 blur-[120px]"
      />
      <div className="relative mx-auto max-w-7xl">
        <p className="inline-flex items-center gap-3 text-xs font-bold tracking-[0.3em] text-gold-300 uppercase">
          <span className="h-px w-8 bg-gold-300" />
          {eyebrow}
        </p>
        <h1 className="mt-4 font-display text-[clamp(2.4rem,7vw,4.4rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-cream-50">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-xl text-lg text-cream-100/70">{description}</p>
        ) : null}
      </div>
    </section>
  );
}
