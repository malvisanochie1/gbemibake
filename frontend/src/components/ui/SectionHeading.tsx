import type { ReactNode } from 'react';

import { Reveal } from '@/components/motion/Reveal';
import { cn } from '@/lib/utils/format';

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  tone = 'dark',
  align = 'left',
  className,
}: SectionHeadingProps) {
  const isLight = tone === 'light';

  return (
    <Reveal className={cn(align === 'center' && 'mx-auto text-center', 'max-w-3xl', className)}>
      <p
        className={cn(
          'inline-flex items-center gap-3 text-xs font-bold tracking-[0.3em] uppercase',
          isLight ? 'text-berry-600' : 'text-gold-300',
        )}
      >
        <span className={cn('h-px w-8', isLight ? 'bg-berry-600' : 'bg-gold-300')} />
        {eyebrow}
      </p>
      <h2
        className={cn(
          'mt-5 font-display text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.95] font-extrabold tracking-[-0.04em]',
          isLight ? 'text-berry-950' : 'text-cream-50',
        )}
      >
        {title}
      </h2>
    </Reveal>
  );
}
