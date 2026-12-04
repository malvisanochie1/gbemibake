'use client';

import { Check, Copy, Landmark, LoaderCircle, Send } from 'lucide-react';
import { useState } from 'react';

import { PAYMENT } from '@/config/site';
import { cn, formatKobo } from '@/lib/utils/format';

interface PaymentDetailsProps {
  /** What the customer writes as the transfer narration: their order number or name. */
  reference: string;
  totalKobo: number;
  hasOtherTreats: boolean;
  /** Shows the "I've made the transfer" button; leave out when the page has its own. */
  onTransferSent?: () => Promise<void>;
}

/** OPay transfer details, each line copyable, with the amount and the order number as narration. */
export function PaymentDetails({
  reference,
  totalKobo,
  hasOtherTreats,
  onTransferSent,
}: PaymentDetailsProps) {
  const [copied, setCopied] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const lines: { label: string; value: string; copyValue?: string; isLarge?: boolean }[] = [
    { label: 'Bank', value: PAYMENT.bankName },
    { label: 'Account number', value: PAYMENT.accountNumber, isLarge: true },
    ...(PAYMENT.accountName ? [{ label: 'Account name', value: PAYMENT.accountName }] : []),
    ...(totalKobo > 0
      ? [{ label: 'Amount', value: formatKobo(totalKobo), copyValue: String(totalKobo / 100) }]
      : []),
    { label: 'Narration', value: reference },
  ];

  const copy = async (key: string, text: string) => {
    await navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopied(key);
    window.setTimeout(() => setCopied((current) => (current === key ? '' : current)), 2000);
  };

  const copyAll = () => copy('all', lines.map((line) => `${line.label}: ${line.value}`).join('\n'));

  const sendConfirmation = async () => {
    if (!onTransferSent) return;
    setIsSending(true);
    setError('');
    try {
      await onTransferSent();
    } catch {
      setError('We could not save that. Check your connection and tap again.');
      setIsSending(false);
    }
  };

  return (
    <div className="rounded-[2rem] bg-berry-950 p-6 text-left text-cream-50 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-gold-300 uppercase">
          <Landmark className="size-4" /> Pay by transfer
        </p>
        <button
          type="button"
          onClick={copyAll}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-gold-200 glass transition-transform active:scale-95"
        >
          {copied === 'all' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied === 'all' ? 'Copied' : 'Copy all'}
        </button>
      </div>

      {totalKobo > 0 ? (
        <p className="mt-3 text-cream-100/80">
          Send <span className="font-bold text-gold-300">{formatKobo(totalKobo)}</span> to the
          account below.
          {hasOtherTreats
            ? ' Gbemi will message you the price of your other treats separately.'
            : ''}
        </p>
      ) : (
        <p className="mt-3 text-cream-100/80">
          Gbemi will message you the price of your treats on WhatsApp first. Please transfer once
          she confirms it.
        </p>
      )}

      <dl className="mt-5 divide-y divide-cream-50/10 overflow-hidden rounded-2xl bg-cream-50/5">
        {lines.map((line) => (
          <div key={line.label} className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <dt className="text-xs font-semibold text-cream-100/55">{line.label}</dt>
              <dd
                className={cn(
                  'truncate font-display font-extrabold tracking-wide',
                  line.isLarge ? 'text-2xl text-gold-300' : 'text-lg',
                )}
              >
                {line.value}
              </dd>
            </div>
            <button
              type="button"
              onClick={() => copy(line.label, line.copyValue ?? line.value)}
              aria-label={`Copy ${line.label.toLowerCase()}`}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-95',
                copied === line.label
                  ? 'bg-gold-300 text-berry-950'
                  : 'bg-cream-50/10 text-cream-50 hover:bg-cream-50/20',
              )}
            >
              {copied === line.label ? (
                <Check className="size-3.5" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied === line.label ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-sm text-cream-100/60">
        Put <span className="font-semibold text-cream-50">{reference}</span> as the narration so
        Gbemi can match your payment.
      </p>

      {onTransferSent ? (
        <button
          type="button"
          onClick={sendConfirmation}
          disabled={isSending}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-gold-300 px-6 py-4 font-bold text-berry-950 transition-transform duration-300 active:scale-[0.97] disabled:opacity-70"
        >
          {isSending ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : (
            <Send className="size-5" />
          )}
          I&apos;ve made the transfer
        </button>
      ) : null}
      {error ? <p className="mt-3 text-center text-sm text-berry-300">{error}</p> : null}
    </div>
  );
}
