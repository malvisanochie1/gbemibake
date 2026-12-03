'use client';

import { usePromoCountdown } from '@/features/promo/use-promo-countdown';

const PHASE_LABEL = {
  upcoming: 'Promo starts in',
  live: 'Promo ends in',
  ended: 'This promo has ended',
} as const;

export function PromoCountdownTiles() {
  const countdown = usePromoCountdown();
  const units = [
    { label: 'Days', value: countdown?.days },
    { label: 'Hours', value: countdown?.hours },
    { label: 'Mins', value: countdown?.minutes },
    { label: 'Secs', value: countdown?.seconds },
  ];

  return (
    <div>
      <p className="text-xs font-bold tracking-[0.3em] text-gold-300 uppercase">
        {countdown ? PHASE_LABEL[countdown.phase] : PHASE_LABEL.live}
      </p>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="flex flex-col items-center rounded-2xl px-2 py-3 glass sm:rounded-3xl sm:py-5"
          >
            <span className="font-display text-3xl font-bold text-cream-50 tabular-nums sm:text-5xl">
              {unit.value === undefined ? '--' : String(unit.value).padStart(2, '0')}
            </span>
            <span className="mt-1 text-[0.65rem] font-semibold tracking-[0.2em] text-cream-100/60 uppercase sm:text-xs">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
