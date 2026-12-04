'use client';

import { BellRing, ExternalLink, Gift, LoaderCircle, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { STATUS_FLOW, STATUS_STYLE, statusLabel } from '@/features/admin/order-status';
import { ApiError } from '@/lib/api/http';
import {
  fetchAdminOrder,
  resendOrderAlert,
  updateAdminOrderStatus,
  type AdminOrderDetail,
} from '@/lib/api/admin.api';
import type { OrderStatus } from '@/lib/api/orders.api';
import { formatDateTime, formatDay } from '@/lib/utils/dates';
import { formatPhone } from '@/lib/utils/phone';
import { useScrollLock } from '@/lib/hooks/use-scroll-lock';
import { cn, formatKobo } from '@/lib/utils/format';

interface OrderDetailPanelProps {
  orderId: string;
  whatsappAlerts: string;
  onClose: () => void;
  onChanged: () => void;
}

export function OrderDetailPanel({
  orderId,
  whatsappAlerts,
  onClose,
  onChanged,
}: OrderDetailPanelProps) {
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  useScrollLock(true);

  useEffect(() => {
    let isCurrent = true;
    fetchAdminOrder(orderId)
      .then((detail) => isCurrent && setOrder(detail))
      .catch(
        (loadError: unknown) =>
          isCurrent &&
          setError(loadError instanceof ApiError ? loadError.message : 'Could not load the order.'),
      );
    return () => {
      isCurrent = false;
    };
  }, [orderId]);

  const run = async (action: string, task: () => Promise<AdminOrderDetail>) => {
    setBusyAction(action);
    setError('');
    try {
      setOrder(await task());
      onChanged();
    } catch (actionError) {
      setError(
        actionError instanceof ApiError
          ? actionError.message
          : 'That did not work. Please try again.',
      );
    } finally {
      setBusyAction('');
    }
  };

  const setStatus = (status: OrderStatus) =>
    run(status, () => updateAdminOrderStatus(orderId, status));

  return (
    <div className="flex h-full flex-col bg-cream-50">
      <div className="flex items-center justify-between border-b border-berry-500/10 px-6 py-4">
        <p className="font-display text-xl font-extrabold text-berry-950">
          {order?.orderNumber ?? 'Order'}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close order"
          className="grid size-10 place-items-center rounded-full bg-white text-berry-900"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">
        {!order && !error ? (
          <LoaderCircle className="mx-auto mt-16 size-7 animate-spin text-berry-500" />
        ) : null}
        {error ? (
          <p
            className="mb-4 rounded-2xl bg-berry-50 px-4 py-3 text-sm font-semibold text-berry-700"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {order ? (
          <div className="space-y-6">
            <section>
              <p className="text-2xl font-extrabold text-berry-950">{order.customerName}</p>
              <p className="mt-1 text-berry-900/65">
                Needed on{' '}
                <span className="font-semibold text-berry-950">{formatDay(order.neededOn)}</span>
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${order.customerPhone}?text=${encodeURIComponent(`Hello ${order.customerName.split(' ')[0]}, this is GbemiBakes about your order ${order.orderNumber}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-berry-500 px-4 py-2.5 text-sm font-bold text-cream-50"
                >
                  <WhatsAppIcon className="size-4" /> WhatsApp {formatPhone(order.customerPhone)}
                </a>
                <a
                  href={`tel:+${order.customerPhone}`}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-berry-900"
                >
                  <Phone className="size-4" /> Call
                </a>
              </div>
            </section>

            <section
              className={cn(
                'rounded-2xl px-4 py-3 text-sm font-semibold',
                order.paymentReportedAt
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-berry-50 text-berry-900/70',
              )}
            >
              {order.paymentReportedAt
                ? `Customer says they sent the transfer · ${formatDateTime(order.paymentReportedAt)}. Check your OPay before confirming.`
                : 'No transfer reported yet.'}
            </section>

            <section>
              <p className="text-xs font-bold tracking-[0.2em] text-berry-900/50 uppercase">
                Status
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {STATUS_FLOW.map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void setStatus(status)}
                    aria-pressed={order.status === status}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition-all duration-300 active:scale-95',
                      order.status === status ? STATUS_STYLE[status] : 'bg-white text-berry-900/70',
                    )}
                  >
                    {busyAction === status ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : null}
                    {statusLabel(status, order.isBaked)}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => {
                    if (window.confirm('Cancel this order?')) void setStatus('cancelled');
                  }}
                  className={cn(
                    'rounded-full px-4 py-2.5 text-sm font-bold',
                    order.status === 'cancelled'
                      ? STATUS_STYLE.cancelled
                      : 'text-berry-700 underline-offset-4 hover:underline',
                  )}
                >
                  {order.status === 'cancelled' ? 'Cancelled' : 'Cancel order'}
                </button>
              </div>
              <a
                href={`/track/${order.trackingToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-berry-700"
              >
                See what the customer sees <ExternalLink className="size-3.5" />
              </a>
            </section>

            <section className="rounded-3xl bg-berry-950 p-5 text-cream-50">
              <ul className="space-y-2">
                {order.items.map((item) => (
                  <li key={item.name} className="flex justify-between gap-4">
                    <span>
                      <span className="font-bold text-gold-300">{item.quantity} ×</span> {item.name}
                    </span>
                    <span className="tabular-nums">{formatKobo(item.lineTotalKobo)}</span>
                  </li>
                ))}
              </ul>
              {order.otherTreats ? (
                <div className="mt-3 rounded-2xl bg-cream-50/5 p-3">
                  <p className="text-xs font-bold tracking-wider text-gold-300 uppercase">
                    Other treats{' '}
                    {order.otherTreatCategories.length > 0
                      ? `(${order.otherTreatCategories.join(', ')})`
                      : ''}{' '}
                    · price to confirm
                  </p>
                  <p className="mt-1 text-sm break-words whitespace-pre-wrap">
                    {order.otherTreats}
                  </p>
                </div>
              ) : null}
              {order.subtotalKobo > 0 ? (
                <dl className="mt-4 space-y-1 border-t border-cream-50/10 pt-3 text-sm">
                  {order.promoApplied ? (
                    <div className="flex justify-between text-gold-300">
                      <dt>Promo 10% off</dt>
                      <dd>−{formatKobo(order.discountKobo)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between font-bold">
                    <dt>Total</dt>
                    <dd className="text-gold-300">{formatKobo(order.totalKobo)}</dd>
                  </div>
                </dl>
              ) : null}
            </section>

            {order.noteMessage ? (
              <section>
                <p className="text-xs font-bold tracking-[0.2em] text-berry-900/50 uppercase">
                  Handwritten note
                </p>
                <p className="mt-2 rounded-2xl bg-white p-4 break-words whitespace-pre-wrap text-berry-950 italic">
                  “{order.noteMessage}”
                </p>
              </section>
            ) : null}

            {order.voiceNoteUrl ? (
              <section>
                <p className="text-xs font-bold tracking-[0.2em] text-berry-900/50 uppercase">
                  Voice note
                </p>
                <audio controls preload="none" src={order.voiceNoteUrl} className="mt-2 w-full" />
                {order.voiceTranscript ? (
                  <p className="mt-2 rounded-2xl bg-white p-4 text-sm break-words whitespace-pre-wrap text-berry-950">
                    {order.voiceTranscript}
                  </p>
                ) : null}
              </section>
            ) : null}

            {order.deliveryNotes ? (
              <section>
                <p className="text-xs font-bold tracking-[0.2em] text-berry-900/50 uppercase">
                  Delivery notes
                </p>
                <p className="mt-2 rounded-2xl bg-white p-4 break-words whitespace-pre-wrap text-berry-950">
                  {order.deliveryNotes}
                </p>
              </section>
            ) : null}

            {order.referrer ? (
              <p className="flex items-start gap-3 rounded-2xl bg-gold-100 p-4 text-sm font-semibold text-berry-900">
                <Gift className="mt-0.5 size-5 shrink-0" />
                Referred by {order.referrer.name} ({formatPhone(order.referrer.phone)}). Include the
                free referral gift.
              </p>
            ) : null}
            {order.customer ? (
              <p className="text-sm text-berry-900/60">
                Customer&apos;s referral code{' '}
                <span className="font-bold text-berry-950">{order.customer.referralCode}</span>
                {order.customer.referralsMade > 0
                  ? ` · has referred ${order.customer.referralsMade} order(s)`
                  : ''}
              </p>
            ) : null}

            <section className="rounded-2xl border border-berry-500/10 bg-white p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-berry-950">
                <BellRing className="size-4 text-berry-500" />
                WhatsApp alert:{' '}
                {order.notificationStatus === 'sent'
                  ? 'sent'
                  : order.notificationStatus === 'failed'
                    ? 'failed'
                    : order.notificationStatus === 'skipped'
                      ? 'not switched on'
                      : 'sending…'}
              </p>
              {order.notificationError ? (
                <p className="mt-1 text-berry-700">{order.notificationError}</p>
              ) : null}
              {whatsappAlerts !== 'off' && order.notificationStatus !== 'sent' ? (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void run('alert', () => resendOrderAlert(orderId))}
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-berry-500 px-4 py-2 font-bold text-cream-50"
                >
                  {busyAction === 'alert' ? <LoaderCircle className="size-4 animate-spin" /> : null}
                  Send to my WhatsApp
                </button>
              ) : null}
            </section>

            <section>
              <p className="text-xs font-bold tracking-[0.2em] text-berry-900/50 uppercase">
                History
              </p>
              <ul className="mt-2 space-y-1 text-sm text-berry-900/70">
                {order.history.map((event, index) => (
                  <li key={`${event.status}-${index}`}>
                    {statusLabel(event.status, order.isBaked)} · {formatDateTime(event.at)}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
