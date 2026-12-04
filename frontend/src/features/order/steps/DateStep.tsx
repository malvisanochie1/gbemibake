'use client';

import type { Dispatch } from 'react';

import { AvailabilityCalendar } from '@/features/order/components/AvailabilityCalendar';
import type { DraftAction, OrderDraft } from '@/features/order/order-draft';
import type { Catalog } from '@/lib/api/orders.api';
import { formatDay } from '@/lib/utils/dates';

interface DateStepProps {
  catalog: Catalog;
  draft: OrderDraft;
  dispatch: Dispatch<DraftAction>;
}

export function DateStep({ catalog, draft, dispatch }: DateStepProps) {
  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-berry-950 sm:text-3xl">
        When do you need it?
      </h2>
      <p className="mt-1 text-berry-900/65">
        Fully booked days are greyed out, so you only see days Gbemi can bake for you.
      </p>
      <div className="mt-6 max-w-md">
        <AvailabilityCalendar
          availability={catalog.availability}
          selected={draft.neededOn}
          onSelect={(neededOn) => dispatch({ type: 'update', patch: { neededOn } })}
        />
      </div>
      {draft.neededOn ? (
        <p className="mt-5 text-lg text-berry-950" aria-live="polite">
          Ready for <span className="font-bold text-berry-500">{formatDay(draft.neededOn)}</span>
        </p>
      ) : null}
    </div>
  );
}
