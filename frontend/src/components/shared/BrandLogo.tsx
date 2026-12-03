import { cn } from '@/lib/utils/format';

interface BrandLogoProps {
  className?: string;
  showMotto?: boolean;
}

/** The GbemiBakes chef-hat mark and wordmark, redrawn from the flyer as vector art. */
export function BrandLogo({ className, showMotto = false }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex flex-col items-start leading-none', className)}>
      <span className="inline-flex items-end gap-[0.12em]">
        <ChefHatMark className="mb-[0.18em] h-[1.05em] w-[1.05em] text-berry-500" />
        <span className="font-display text-[1em] font-extrabold tracking-[-0.03em]">
          <span className="text-berry-950">Gbemi</span>
          <span className="text-berry-500">Bakes</span>
        </span>
      </span>
      {showMotto ? (
        <span className="mt-[0.3em] self-center text-[0.32em] font-semibold tracking-wide text-berry-900">
          …leaving a lasting impact
        </span>
      ) : null}
    </span>
  );
}

function ChefHatMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className} fill="currentColor">
      <path d="M14 30c-5.5-.8-9-5-9-10 0-5.6 4.5-10 10-10 1 0 2 .1 2.9.4C20 6.6 23.8 4.5 28 4.5c5.6 0 10.3 3.8 11.6 9 4.4 1 7.4 4.9 7.4 9.5 0 4.8-3.4 8.7-8 9.4V36H14v-6Z" />
      <path d="M14 38.5h25v3.5a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2v-3.5Z" />
    </svg>
  );
}
