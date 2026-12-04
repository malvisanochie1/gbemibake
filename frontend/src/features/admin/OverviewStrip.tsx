'use client';

import type { AdminOverview } from '@/lib/api/admin.api';
import { formatShortDay } from '@/lib/utils/dates';
import { cn } from '@/lib/utils/format';

interface OverviewStripProps {
  overview: AdminOverview;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

/** The next two weeks at a glance: how full each day is, tap a day to filter. */
export function OverviewStrip({ overview, selectedDate, onSelectDate }: OverviewStripProps) {
  return (
    <div className="-mx-[6%] [scrollbar-width:none] overflow-x-auto px-[6%] pb-2">
      <div className="flex w-max gap-2">
        {overview.days.map((day) => {
          const fill = Math.min(1, day.orders / Math.max(1, overview.dailyOrderLimit));
          const isSelected = day.date === selectedDate;
          const isFull = day.orders >= overview.dailyOrderLimit;
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => onSelectDate(isSelected ? '' : day.date)}
              aria-pressed={isSelected}
              className={cn(
                'w-24 shrink-0 rounded-2xl border p-3 text-left transition-colors duration-300',
                isSelected
                  ? 'border-berry-500 bg-berry-500 text-cream-50'
                  : 'border-berry-500/10 bg-white text-berry-950',
              )}
            >
              <p
                className={cn(
                  'text-xs font-semibold',
                  isSelected ? 'text-cream-100' : 'text-berry-900/55',
                )}
              >
                {day.date === overview.today ? 'Today' : formatShortDay(day.date)}
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                {day.isClosed ? '–' : day.orders}
                <span
                  className={cn(
                    'text-xs font-semibold',
                    isSelected ? 'text-cream-100' : 'text-berry-900/45',
                  )}
                >
                  {day.isClosed ? ' closed' : `/${overview.dailyOrderLimit}`}
                </span>
              </p>
              <span
                className={cn(
                  'mt-2 block h-1 rounded-full',
                  isSelected ? 'bg-cream-50/25' : 'bg-berry-900/10',
                )}
              >
                <span
                  className={cn(
                    'block h-full rounded-full',
                    isFull ? 'bg-gold-400' : isSelected ? 'bg-cream-50' : 'bg-berry-500',
                  )}
                  style={{ width: `${fill * 100}%` }}
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
