'use client';

import { AudioLines, LoaderCircle, Phone, PhoneOff } from 'lucide-react';

import { useVoiceCall, type ToolHandler } from '@/features/order/voice-call/use-voice-call';
import { cn } from '@/lib/utils/format';

const STATE_LABEL = {
  idle: '',
  connecting: 'Connecting…',
  listening: 'Listening… go ahead and speak',
  speaking: 'GbemiBakes assistant is speaking',
  ended: 'Call ended. Your order is filled in below.',
  error: '',
} as const;

/** "Order by talking": the assistant asks the questions and fills in the form live. */
export function VoiceCallPanel({
  onTool,
  maxMinutes,
}: {
  onTool: ToolHandler;
  maxMinutes: number;
}) {
  const call = useVoiceCall(onTool);
  const isLive =
    call.state === 'listening' || call.state === 'speaking' || call.state === 'connecting';

  return (
    <section className="grain relative overflow-hidden rounded-[2rem] bg-berry-950 p-6 text-cream-50 sm:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-berry-600/40 blur-3xl"
      />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.3em] text-gold-300 uppercase">New</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
            Order by talking
          </h2>
          <p className="mt-1 max-w-md text-cream-100/70">
            Prefer to speak? Our AI assistant asks what you&apos;d like and fills in your order as
            you talk.
          </p>
          {isLive || call.state === 'ended' ? (
            <p
              className="mt-3 flex items-center gap-2 font-semibold text-gold-200"
              aria-live="polite"
            >
              {call.state === 'connecting' ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : null}
              {call.state === 'speaking' || call.state === 'listening' ? (
                <AudioLines
                  className={cn('size-5', call.state === 'speaking' && 'animate-pulse')}
                />
              ) : null}
              {STATE_LABEL[call.state]}
              {call.state === 'listening' || call.state === 'speaking' ? (
                <span className="text-cream-100/50 tabular-nums">
                  · {Math.floor(call.secondsLeft / 60)}:
                  {String(call.secondsLeft % 60).padStart(2, '0')}
                </span>
              ) : null}
            </p>
          ) : null}
          {call.error ? (
            <p className="mt-3 text-sm text-berry-300" role="alert">
              {call.error}
            </p>
          ) : null}
        </div>

        {isLive ? (
          <button
            type="button"
            onClick={call.hangUp}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-cream-50 px-6 py-4 font-bold text-berry-950 transition-transform duration-300 active:scale-95"
          >
            <PhoneOff className="size-5 text-berry-600" />
            End call
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void call.start()}
            className="relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gold-300 px-6 py-4 font-bold text-berry-950 shadow-[0_15px_40px_-12px_rgb(255_217_119/0.7)] transition-transform duration-300 active:scale-95"
          >
            <Phone className="size-5" />
            {call.state === 'ended' || call.state === 'error' ? 'Call again' : 'Start talking'}
          </button>
        )}
      </div>
      <p className="relative mt-4 text-xs text-cream-100/45">
        You&apos;re speaking with an AI assistant. Calls last up to {maxMinutes} minutes.
      </p>
    </section>
  );
}
