'use client';

import { Check, Copy, Gift, PackageSearch, Share2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { publicEnv } from '@/config/env';
import type { PlacedOrder } from '@/lib/api/orders.api';
import { formatDay } from '@/lib/utils/dates';
import { formatKobo } from '@/lib/utils/format';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

export function OrderConfirmation({ order, firstName }: { order: PlacedOrder; firstName: string }) {
  const [hasCopied, setHasCopied] = useState(false);
  const referralLink = `${publicEnv.siteUrl}/order?ref=${order.referralCode}`;
  const trackingPath = `/track/${order.trackingToken}`;

  const shareReferral = async () => {
    const shareText = `Order sweet treats from GbemiBakes with my code ${order.referralCode} and get a FREE gift!`;
    if (navigator.share) {
      await navigator
        .share({ title: 'GbemiBakes', text: shareText, url: referralLink })
        .catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(`${shareText} ${referralLink}`).catch(() => undefined);
    setHasCopied(true);
    window.setTimeout(() => setHasCopied(false), 2500);
  };

  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-berry-500 text-cream-50 shadow-[0_20px_50px_-15px_rgb(229_9_20/0.9)]">
        <Check className="size-10" strokeWidth={3} />
      </span>
      <p className="mt-8 font-script text-3xl text-berry-500">Thank you, {firstName}!</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-berry-950 sm:text-5xl">
        Your order is in.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-lg text-berry-900/70">
        Gbemi has received it and will confirm with you shortly. Keep your tracking link to follow
        every step.
      </p>

      <div className="mt-8 rounded-[2rem] bg-white p-6 text-left shadow-[0_40px_80px_-50px_rgb(92_3_10/0.5)] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-berry-900/50 uppercase">
              Order number
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-wide text-berry-950">
              {order.orderNumber}
            </p>
          </div>
          {order.totalKobo ? (
            <div className="text-right">
              <p className="text-xs font-bold tracking-[0.25em] text-berry-900/50 uppercase">
                Total
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold text-berry-500">
                {formatKobo(order.totalKobo)}
              </p>
              {order.hasOtherTreats ? (
                <p className="text-xs text-berry-900/55">+ other treats, priced by Gbemi</p>
              ) : null}
            </div>
          ) : null}
        </div>
        {order.neededOn ? (
          <p className="mt-4 text-berry-900/70">
            Needed on{' '}
            <span className="font-semibold text-berry-950">{formatDay(order.neededOn)}</span>
          </p>
        ) : null}
        <Link
          href={trackingPath}
          className="mt-6 flex items-center justify-center gap-3 rounded-full bg-berry-500 px-6 py-4 font-bold text-cream-50 transition-transform duration-300 active:scale-[0.97]"
        >
          <PackageSearch className="size-5" />
          Track my order
        </Link>
      </div>

      {order.referralCode ? (
        <div className="mt-6 rounded-[2rem] bg-berry-950 p-6 text-left text-cream-50 sm:p-8">
          <p className="flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-gold-300 uppercase">
            <Gift className="size-4" /> Share the sweetness
          </p>
          <p className="mt-3 text-lg">
            Every order placed with your code{' '}
            <span className="font-bold text-gold-300">{order.referralCode}</span> comes with a FREE
            gift.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={shareReferral}
              className="inline-flex items-center gap-2 rounded-full bg-gold-300 px-5 py-3 font-bold text-berry-950 transition-transform duration-300 active:scale-95"
            >
              {hasCopied ? <Copy className="size-4" /> : <Share2 className="size-4" />}
              {hasCopied ? 'Link copied' : 'Share my link'}
            </button>
          </div>
        </div>
      ) : null}

      <a
        href={buildWhatsAppLink(`Hello GbemiBakes, I just placed order ${order.orderNumber}.`)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-berry-700 underline-offset-4 hover:underline"
      >
        <WhatsAppIcon className="size-4" />
        Need to chat? Message us on WhatsApp
      </a>
    </div>
  );
}
