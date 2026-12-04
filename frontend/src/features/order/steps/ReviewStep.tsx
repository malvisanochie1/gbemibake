'use client';

import { Mic, Phone, User } from 'lucide-react';

import { publicEnv } from '@/config/env';
import { HumanCheck } from '@/features/order/components/HumanCheck';
import type { OrderDraft } from '@/features/order/order-draft';
import type { Catalog } from '@/lib/api/orders.api';

interface ReviewStepProps {
  catalog: Catalog;
  draft: OrderDraft;
  onHumanCheckToken: (token: string) => void;
}

export function ReviewStep({ catalog, draft, onHumanCheckToken }: ReviewStepProps) {
  const needsHumanCheck = catalog.isHumanCheckRequired && Boolean(publicEnv.turnstileSiteKey);

  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-berry-950 sm:text-3xl">
        Check and place your order
      </h2>
      <p className="mt-1 text-berry-900/65">
        Gbemi gets your order straight away and will confirm it with you.
      </p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-4">
          <User className="size-5 text-berry-500" />
          <div>
            <dt className="text-xs font-bold tracking-wider text-berry-900/50 uppercase">Name</dt>
            <dd className="font-semibold text-berry-950">{draft.name}</dd>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white p-4">
          <Phone className="size-5 text-berry-500" />
          <div>
            <dt className="text-xs font-bold tracking-wider text-berry-900/50 uppercase">Phone</dt>
            <dd className="font-semibold text-berry-950">{draft.phone}</dd>
          </div>
        </div>
        {draft.voiceNoteId ? (
          <div className="flex items-center gap-3 rounded-2xl bg-white p-4 sm:col-span-2">
            <Mic className="size-5 text-berry-500" />
            <div className="min-w-0">
              <dt className="text-xs font-bold tracking-wider text-berry-900/50 uppercase">
                Voice note
              </dt>
              <dd className="truncate font-semibold text-berry-950">
                {draft.voiceTranscript || 'Attached for Gbemi to listen to'}
              </dd>
            </div>
          </div>
        ) : null}
        {draft.deliveryNotes ? (
          <div className="rounded-2xl bg-white p-4 sm:col-span-2">
            <dt className="text-xs font-bold tracking-wider text-berry-900/50 uppercase">
              Delivery notes
            </dt>
            <dd className="mt-1 break-words text-berry-950">{draft.deliveryNotes}</dd>
          </div>
        ) : null}
      </dl>

      {needsHumanCheck && publicEnv.turnstileSiteKey ? (
        <div className="mt-6">
          <HumanCheck siteKey={publicEnv.turnstileSiteKey} onToken={onHumanCheckToken} />
        </div>
      ) : null}
    </div>
  );
}
