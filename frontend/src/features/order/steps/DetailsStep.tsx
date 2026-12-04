'use client';

import { Gift } from 'lucide-react';
import type { Dispatch } from 'react';

import { TextAreaField, TextField } from '@/components/ui/FormField';
import { VoiceNoteRecorder } from '@/features/order/components/VoiceNoteRecorder';
import type { DraftAction, OrderDraft } from '@/features/order/order-draft';
import type { Catalog } from '@/lib/api/orders.api';

interface DetailsStepProps {
  catalog: Catalog;
  draft: OrderDraft;
  dispatch: Dispatch<DraftAction>;
  referrerName?: string;
}

export function DetailsStep({ catalog, draft, dispatch, referrerName }: DetailsStepProps) {
  const update = (patch: Partial<OrderDraft>) => dispatch({ type: 'update', patch });

  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-berry-950 sm:text-3xl">
          Your details
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <TextField
            label="Your name"
            autoComplete="name"
            maxLength={60}
            value={draft.name}
            onChange={(event) => update({ name: event.target.value })}
            placeholder="e.g. Ada Obi"
          />
          <TextField
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={24}
            value={draft.phone}
            onChange={(event) => update({ phone: event.target.value })}
            placeholder="e.g. 0803 123 4567"
            hint="Gbemi will use this to confirm your order."
          />
          <TextAreaField
            className="sm:col-span-2"
            label="Delivery address or notes"
            optional
            rows={2}
            maxLength={300}
            value={draft.deliveryNotes}
            onChange={(event) => update({ deliveryNotes: event.target.value })}
            placeholder="Where it's going, or anything we should know"
          />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-berry-950 sm:text-3xl">
          Personal touches
        </h2>
        <div className="mt-5 space-y-5">
          <TextAreaField
            label="Your free handwritten note"
            optional
            rows={3}
            maxLength={240}
            value={draft.noteMessage}
            onChange={(event) => update({ noteMessage: event.target.value })}
            placeholder="e.g. Happy birthday, mum! Thank you for everything."
            hint="Every package comes with a FREE handwritten note."
          />

          <div>
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-semibold text-berry-950">Explain it in your own voice</span>
              <span className="text-xs font-semibold text-berry-900/45">Optional</span>
            </p>
            <div className="mt-2">
              <VoiceNoteRecorder
                maxSeconds={catalog.voiceNotes.maxSeconds}
                isTranscriptionEnabled={catalog.voiceNotes.isTranscriptionEnabled}
                voiceNoteId={draft.voiceNoteId}
                transcript={draft.voiceTranscript}
                onSaved={(voiceNoteId, voiceTranscript) => update({ voiceNoteId, voiceTranscript })}
                onCleared={() => update({ voiceNoteId: '', voiceTranscript: '' })}
                onTranscriptChange={(voiceTranscript) => update({ voiceTranscript })}
              />
            </div>
          </div>

          <TextField
            label="Referral code"
            optional
            maxLength={12}
            autoCapitalize="characters"
            value={draft.referralCode}
            onChange={(event) =>
              update({ referralCode: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })
            }
            placeholder="e.g. 7KQ2MA"
            hint={
              referrerName ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-berry-600">
                  <Gift className="size-4" /> Referred by {referrerName}: a free gift comes with
                  this order!
                </span>
              ) : (
                'Got a code from a friend? Orders placed through a referral come with a FREE gift.'
              )
            }
          />

          {/* Hidden from people; bots fill it in and their orders are dropped. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input
                tabIndex={-1}
                autoComplete="off"
                value={draft.website}
                onChange={(event) => update({ website: event.target.value })}
              />
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}
