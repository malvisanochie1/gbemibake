import { Gift, PenLine } from 'lucide-react';

import type { PricePreview } from '@/features/order/order-draft';
import type { Catalog } from '@/lib/api/orders.api';
import { formatDay } from '@/lib/utils/dates';
import { formatKobo } from '@/lib/utils/format';

interface OrderSummaryCardProps {
  preview: PricePreview;
  catalog: Catalog;
  neededOn: string;
  otherTreats: string;
  otherTreatCategories: string[];
  noteMessage: string;
  referrerName?: string;
}

export function OrderSummaryCard({
  preview,
  catalog,
  neededOn,
  otherTreats,
  otherTreatCategories,
  noteMessage,
  referrerName,
}: OrderSummaryCardProps) {
  const categoryNames = otherTreatCategories
    .map(
      (slug) => catalog.requestCategories.find((category) => category.slug === slug)?.name ?? slug,
    )
    .join(', ');

  return (
    <div className="rounded-[1.75rem] bg-berry-950 p-6 text-cream-50 shadow-[0_40px_80px_-50px_rgb(31_1_4)] sm:p-7">
      <p className="text-xs font-bold tracking-[0.3em] text-gold-300 uppercase">Your order</p>

      {preview.lines.length === 0 && !preview.hasOtherTreats ? (
        <p className="mt-4 text-cream-100/60">Nothing yet. Add a treat to get started.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {preview.lines.map((line) => (
            <li key={line.slug} className="flex justify-between gap-4">
              <span>
                <span className="font-bold text-gold-300">{line.quantity} ×</span> {line.name}
              </span>
              <span className="font-semibold tabular-nums">{formatKobo(line.lineTotalKobo)}</span>
            </li>
          ))}
          {preview.hasOtherTreats ? (
            <li className="flex justify-between gap-4">
              <span className="min-w-0">
                {categoryNames || 'Other treats'}
                {otherTreats ? (
                  <span className="mt-0.5 block truncate text-sm text-cream-100/55">
                    {otherTreats}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 text-sm text-gold-200">Price to confirm</span>
            </li>
          ) : null}
        </ul>
      )}

      {preview.subtotalKobo > 0 ? (
        <dl className="mt-5 space-y-2 border-t border-cream-50/10 pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-cream-100/65">Subtotal</dt>
            <dd className="tabular-nums">{formatKobo(preview.subtotalKobo)}</dd>
          </div>
          {preview.discountKobo > 0 ? (
            <div className="flex justify-between gap-4 text-gold-300">
              <dt>
                {catalog.promo.title} · {catalog.promo.discountPercent}% off
              </dt>
              <dd className="whitespace-nowrap tabular-nums">
                −{formatKobo(preview.discountKobo)}
              </dd>
            </div>
          ) : null}
          <div className="flex items-end justify-between pt-2">
            <dt className="font-semibold">Total</dt>
            <dd className="font-display text-3xl font-extrabold text-gold-300 tabular-nums">
              {formatKobo(preview.totalKobo)}
            </dd>
          </div>
          {preview.hasOtherTreats ? (
            <p className="text-right text-xs text-cream-100/55">+ other treats, priced by Gbemi</p>
          ) : null}
        </dl>
      ) : null}

      {neededOn ? (
        <p className="mt-5 rounded-2xl bg-cream-50/5 px-4 py-3 text-sm">
          <span className="text-cream-100/60">Needed on </span>
          <span className="font-semibold">{formatDay(neededOn)}</span>
        </p>
      ) : null}
      {noteMessage ? (
        <p className="mt-3 flex gap-3 rounded-2xl bg-cream-50/5 px-4 py-3 text-sm">
          <PenLine className="mt-0.5 size-4 shrink-0 text-gold-300" />
          <span className="min-w-0 break-words italic">“{noteMessage}”</span>
        </p>
      ) : null}
      {referrerName ? (
        <p className="mt-3 flex gap-3 rounded-2xl bg-gold-300/10 px-4 py-3 text-sm text-gold-200">
          <Gift className="mt-0.5 size-4 shrink-0" />
          Referred by {referrerName}: a free gift comes with this order!
        </p>
      ) : null}
    </div>
  );
}
