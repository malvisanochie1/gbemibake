'use client';

import {
  Cake,
  Check,
  CircleCheckBig,
  CookingPot,
  PackageCheck,
  ReceiptText,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon';
import { ApiError } from '@/lib/api/http';
import { PaymentDetails } from '@/features/payment/PaymentDetails';
import {
  fetchTrackedOrder,
  reportPaymentSent,
  type OrderStatus,
  type TrackedOrder,
} from '@/lib/api/orders.api';
import { formatDateTime, formatDay } from '@/lib/utils/dates';
import { cn, formatKobo } from '@/lib/utils/format';
import { buildWhatsAppLink } from '@/lib/utils/whatsapp';

interface JourneyStep {
  status: OrderStatus;
  label: string;
  detail: string;
  icon: typeof Check;
}

/** The kitchen step reads "Baking" only when the order has baked treats; parfaits are made fresh. */
const journeyFor = (isBaked: boolean): JourneyStep[] => [
  {
    status: 'received',
    label: 'Order received',
    detail: 'Gbemi has your order.',
    icon: ReceiptText,
  },
  {
    status: 'confirmed',
    label: 'Confirmed',
    detail: 'Your order is confirmed.',
    icon: CircleCheckBig,
  },
  isBaked
    ? {
        status: 'preparing',
        label: 'Baking',
        detail: 'Your treats are in the oven.',
        icon: CookingPot,
      }
    : {
        status: 'preparing',
        label: 'Being made',
        detail: 'Your parfait is being layered fresh.',
        icon: CookingPot,
      },
  { status: 'ready', label: 'Ready', detail: 'Ready for pickup or on its way.', icon: Cake },
  { status: 'delivered', label: 'Delivered', detail: 'Enjoy the celebration!', icon: PackageCheck },
];

const REFRESH_MS = 30_000;

export function TrackingView({ token }: { token: string }) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;
    const load = () =>
      fetchTrackedOrder(token)
        .then((tracked) => {
          if (!isActive) return;
          setOrder(tracked);
          setError('');
        })
        .catch((loadError: unknown) => {
          if (isActive) {
            setError(
              loadError instanceof ApiError ? loadError.message : 'We could not load your order.',
            );
          }
        });

    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, REFRESH_MS);
    return () => {
      isActive = false;
      window.clearInterval(timer);
    };
  }, [token]);

  if (error && !order) {
    return (
      <p className="mx-auto max-w-md px-[6%] py-24 text-center text-lg text-berry-950">{error}</p>
    );
  }
  if (!order) {
    return (
      <div
        className="mx-auto h-96 max-w-3xl animate-pulse rounded-[2rem] bg-berry-50"
        aria-busy="true"
      />
    );
  }

  const JOURNEY = journeyFor(order.isBaked);
  const isCancelled = order.status === 'cancelled';
  const isAwaitingPayment =
    !order.paymentReportedAt && (order.status === 'received' || order.status === 'confirmed');
  const reachedIndex = JOURNEY.findIndex((step) => step.status === order.status);
  const reachedAt = new Map(order.history.map((event) => [event.status, event.at]));

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-[6%] py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="rounded-[2rem] bg-white p-6 shadow-[0_40px_80px_-50px_rgb(92_3_10/0.5)] sm:p-8">
        <p className="text-xs font-bold tracking-[0.25em] text-berry-900/50 uppercase">
          Order {order.orderNumber}
        </p>
        <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-berry-950">
          {isCancelled ? 'This order was cancelled' : `Hi ${order.firstName}, here's your order`}
        </h2>
        <p className="mt-2 text-berry-900/65">
          Needed on{' '}
          <span className="font-semibold text-berry-950">{formatDay(order.neededOn)}</span>
        </p>

        {isCancelled ? (
          <p className="mt-8 flex items-center gap-3 rounded-2xl bg-berry-50 p-5 text-berry-800">
            <XCircle className="size-6 shrink-0" /> Please message us on WhatsApp if you have any
            questions.
          </p>
        ) : (
          <ol className="mt-8 space-y-1" aria-label="Order progress">
            {JOURNEY.map((step, index) => {
              const isDone = index <= reachedIndex;
              const isCurrent = index === reachedIndex;
              const Icon = step.icon;
              const at = reachedAt.get(step.status);
              return (
                <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
                  {index < JOURNEY.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-12 left-6 h-[calc(100%-3rem)] w-0.5 -translate-x-1/2 rounded-full',
                        index < reachedIndex ? 'bg-berry-500' : 'bg-berry-900/10',
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      'relative grid size-12 shrink-0 place-items-center rounded-full transition-colors duration-700',
                      isDone ? 'bg-berry-500 text-cream-50' : 'bg-berry-50 text-berry-900/35',
                      isCurrent && 'shadow-[0_0_0_6px_rgb(229_9_20/0.15)]',
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <div className="pt-1">
                    <p
                      className={cn(
                        'font-display text-lg font-bold',
                        isDone ? 'text-berry-950' : 'text-berry-900/40',
                      )}
                    >
                      {step.label}
                    </p>
                    <p
                      className={cn('text-sm', isDone ? 'text-berry-900/65' : 'text-berry-900/35')}
                    >
                      {at ? formatDateTime(at) : step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-6 text-xs text-berry-900/45">This page updates on its own.</p>
      </section>

      <aside className="space-y-4">
        {isAwaitingPayment ? (
          <PaymentDetails
            orderNumber={order.orderNumber}
            totalKobo={order.totalKobo}
            hasOtherTreats={order.hasOtherTreats}
            onTransferSent={async () => {
              const { paymentReportedAt } = await reportPaymentSent(token);
              setOrder((current) => (current ? { ...current, paymentReportedAt } : current));
            }}
          />
        ) : null}
        {order.paymentReportedAt && !isCancelled ? (
          <p className="flex items-center gap-3 rounded-[1.5rem] bg-gold-100 px-5 py-4 text-sm font-semibold text-berry-900">
            <CircleCheckBig className="size-5 shrink-0 text-berry-500" />
            Transfer sent. Gbemi will confirm your payment shortly.
          </p>
        ) : null}
        <div className="rounded-[2rem] bg-berry-950 p-6 text-cream-50 sm:p-7">
          <p className="text-xs font-bold tracking-[0.3em] text-gold-300 uppercase">Your treats</p>
          <ul className="mt-4 space-y-3">
            {order.items.map((item) => (
              <li key={item.name} className="flex justify-between gap-4">
                <span>
                  <span className="font-bold text-gold-300">{item.quantity} ×</span> {item.name}
                </span>
                <span className="tabular-nums">{formatKobo(item.lineTotalKobo)}</span>
              </li>
            ))}
            {order.otherTreats ? (
              <li>
                <span className="text-sm text-gold-200">Other treats · price to confirm</span>
                <span className="mt-1 block text-sm break-words text-cream-100/70">
                  {order.otherTreats}
                </span>
              </li>
            ) : null}
          </ul>
          {order.subtotalKobo > 0 ? (
            <dl className="mt-5 space-y-1.5 border-t border-cream-50/10 pt-4 text-sm">
              {order.promoApplied ? (
                <div className="flex justify-between text-gold-300">
                  <dt>Promo 10% off</dt>
                  <dd>−{formatKobo(order.discountKobo)}</dd>
                </div>
              ) : null}
              <div className="flex items-end justify-between">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-2xl font-extrabold text-gold-300">
                  {formatKobo(order.totalKobo)}
                </dd>
              </div>
            </dl>
          ) : null}
          {order.noteMessage ? (
            <p className="mt-5 rounded-2xl bg-cream-50/5 px-4 py-3 text-sm italic">
              “{order.noteMessage}”
            </p>
          ) : null}
        </div>
        <a
          href={buildWhatsAppLink(
            `Hello GbemiBakes, I have a question about order ${order.orderNumber}.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-full border border-berry-500/20 bg-white px-5 py-4 font-bold text-berry-900"
        >
          <WhatsAppIcon className="size-5 text-berry-600" /> Questions? Chat on WhatsApp
        </a>
      </aside>
    </div>
  );
}
