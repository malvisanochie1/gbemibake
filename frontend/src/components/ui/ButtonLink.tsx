import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils/format';

type Variant = 'gold' | 'glass' | 'berry';

interface ButtonLinkProps extends Omit<ComponentProps<'a'>, 'className'> {
  variant?: Variant;
  icon?: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  gold: 'bg-gold-300 text-berry-950 shadow-[0_14px_40px_-12px_rgb(255_217_119/0.65)] hover:bg-gold-200',
  glass: 'glass text-cream-50 hover:bg-cream-50/15',
  berry:
    'bg-berry-500 text-cream-50 shadow-[0_14px_40px_-14px_rgb(229_9_20/0.8)] hover:bg-berry-400',
};

/** Pill link that eases down on press and settles back on release. */
export function ButtonLink({
  variant = 'gold',
  icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a
      {...props}
      className={cn(
        'group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full px-6 py-3.5 text-sm font-bold tracking-wide transition-[transform,background-color,box-shadow] duration-500 ease-(--ease-silk) active:scale-[0.96] sm:px-7 sm:py-4 sm:text-[0.95rem]',
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/35 opacity-0 blur-md transition-all duration-1000 ease-(--ease-silk) group-hover:left-[120%] group-hover:opacity-100"
      />
      {icon}
      <span className="relative">{children}</span>
    </a>
  );
}
