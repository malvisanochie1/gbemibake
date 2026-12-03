import { PROMO } from '@/config/site';
import { cn } from '@/lib/utils/format';

const RING_TEXT = `${PROMO.durationLabel} • ${PROMO.datesLabel} • `.toUpperCase();

/** Gold seal with a slowly turning ring of text, after the flyer's "10% OFF" badge. */
export function PromoStamp({ className }: { className?: string }) {
  return (
    <div className={cn('relative grid aspect-square place-items-center', className)}>
      <svg viewBox="0 0 200 200" className="motion-spin absolute inset-0" aria-hidden="true">
        <defs>
          <path id="promo-stamp-ring" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <circle cx="100" cy="100" r="98" className="fill-gold-300" />
        <circle cx="100" cy="100" r="64" className="fill-berry-500" />
        <text className="fill-berry-950 text-[15px] font-extrabold tracking-[0.18em]">
          <textPath href="#promo-stamp-ring">{RING_TEXT}</textPath>
        </text>
      </svg>
      <div className="relative text-center leading-none text-cream-50">
        <span className="block font-display text-[clamp(1.6rem,4vw,2.6rem)] font-extrabold">
          {PROMO.discountPercent}%
        </span>
        <span className="block text-[clamp(0.7rem,1.4vw,0.95rem)] font-extrabold tracking-[0.3em]">
          OFF
        </span>
      </div>
    </div>
  );
}
