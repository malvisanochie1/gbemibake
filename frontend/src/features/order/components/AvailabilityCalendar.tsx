'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import type { Catalog } from '@/lib/api/orders.api';
import { addMonths, formatDay, monthGrid, monthKey, monthLabel } from '@/lib/utils/dates';
import { cn } from '@/lib/utils/format';

interface AvailabilityCalendarProps {
  availability: Catalog['availability'];
  selected: string;
  onSelect: (isoDate: string) => void;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

type DayState = 'outside' | 'closed' | 'full' | 'open';

export function AvailabilityCalendar({
  availability,
  selected,
  onSelect,
}: AvailabilityCalendarProps) {
  const firstMonth = monthKey(availability.minDate);
  const lastMonth = monthKey(availability.maxDate);
  const [visibleMonth, setVisibleMonth] = useState(selected ? monthKey(selected) : firstMonth);

  const stateOf = (isoDate: string): DayState => {
    if (isoDate < availability.minDate || isoDate > availability.maxDate) return 'outside';
    if (availability.closedDates.includes(isoDate)) return 'closed';
    if (availability.fullDates.includes(isoDate)) return 'full';
    return 'open';
  };

  return (
    <div className="rounded-[1.75rem] border border-berry-500/10 bg-white p-4 shadow-[0_30px_60px_-45px_rgb(92_3_10/0.6)] sm:p-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setVisibleMonth((month) => addMonths(month, -1))}
          disabled={visibleMonth <= firstMonth}
          aria-label="Previous month"
          className="grid size-10 place-items-center rounded-full text-berry-700 transition-colors hover:bg-berry-50 disabled:opacity-30"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="font-display text-lg font-bold text-berry-950" aria-live="polite">
          {monthLabel(visibleMonth)}
        </p>
        <button
          type="button"
          onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
          disabled={visibleMonth >= lastMonth}
          aria-label="Next month"
          className="grid size-10 place-items-center rounded-full text-berry-700 transition-colors hover:bg-berry-50 disabled:opacity-30"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-bold tracking-wider text-berry-900/45 uppercase">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1">
            {day}
          </span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {monthGrid(visibleMonth).map((isoDate, index) => {
          if (!isoDate) return <span key={`blank-${index}`} />;
          const state = stateOf(isoDate);
          const isSelected = isoDate === selected;
          const isBookable = state === 'open';
          return (
            <button
              key={isoDate}
              type="button"
              disabled={!isBookable}
              onClick={() => onSelect(isoDate)}
              aria-pressed={isSelected}
              aria-label={`${formatDay(isoDate)}${state === 'full' ? ', fully booked' : state === 'closed' ? ', closed' : ''}`}
              className={cn(
                'relative aspect-square rounded-2xl text-sm font-semibold tabular-nums transition-all duration-300',
                isSelected &&
                  'bg-berry-500 text-cream-50 shadow-[0_10px_25px_-10px_rgb(229_9_20/0.9)]',
                !isSelected && isBookable && 'text-berry-950 hover:bg-berry-50 active:scale-95',
                state === 'outside' && 'text-berry-900/20',
                (state === 'full' || state === 'closed') && 'text-berry-900/30 line-through',
              )}
            >
              {Number(isoDate.slice(8))}
              {state === 'full' ? (
                <span className="absolute inset-x-0 bottom-1 text-[0.55rem] font-bold tracking-wide no-underline">
                  FULL
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-berry-900/60">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-berry-500" /> Your day
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-berry-900/15" /> Fully booked or closed
        </span>
      </div>
    </div>
  );
}
