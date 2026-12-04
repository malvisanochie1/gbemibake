'use client';

import { ChevronLeft, ChevronRight, Gift, Mic, RefreshCw, Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { OrderDetailPanel } from '@/features/admin/OrderDetailPanel';
import { STATUS_STYLE, statusLabel } from '@/features/admin/order-status';
import { OverviewStrip } from '@/features/admin/OverviewStrip';
import { SettingsPanel } from '@/features/admin/SettingsPanel';
import { ApiError } from '@/lib/api/http';
import {
  fetchAdminOrders,
  fetchOverview,
  type AdminOrderSummary,
  type AdminOverview,
} from '@/lib/api/admin.api';
import type { OrderStatus } from '@/lib/api/orders.api';
import { formatShortDay } from '@/lib/utils/dates';
import { cn, formatKobo } from '@/lib/utils/format';

const FILTERS: { value: '' | OrderStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'received', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready', label: 'Ready' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const REFRESH_MS = 45_000;

interface AdminDashboardProps {
  whatsappAlerts: string;
  onSignedOut: () => void;
  onSessionExpired: () => void;
}

export function AdminDashboard({
  whatsappAlerts,
  onSignedOut,
  onSessionExpired,
}: AdminDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openOrderId = searchParams.get('order') ?? '';
  const [tab, setTab] = useState<'orders' | 'settings'>('orders');
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [neededOn, setNeededOn] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');

  const handleError = useCallback(
    (loadError: unknown) => {
      if (loadError instanceof ApiError && loadError.status === 401) {
        onSessionExpired();
        return;
      }
      setError(loadError instanceof ApiError ? loadError.message : 'Could not load orders.');
    },
    [onSessionExpired],
  );

  const load = useCallback(async () => {
    try {
      const [list, days] = await Promise.all([
        fetchAdminOrders({ status, neededOn, search: search.trim(), page }),
        fetchOverview(),
      ]);
      setOrders(list.orders);
      setTotal(list.total);
      setPageSize(list.pageSize);
      setOverview(days);
      setError('');
    } catch (loadError) {
      handleError(loadError);
    }
  }, [status, neededOn, search, page, handleError]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const openOrder = (id: string) =>
    router.push(id ? `/admin?order=${id}` : '/admin', { scroll: false });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const newCount = orders.filter((order) => order.status === 'received').length;

  return (
    <div className="mx-auto max-w-7xl px-[6%] pt-28 pb-16 sm:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.3em] text-berry-600 uppercase">GbemiBakes</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold tracking-tight text-berry-950">
            Orders
          </h1>
        </div>
        <div className="flex gap-2 rounded-full bg-white p-1">
          {(['orders', 'settings'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              aria-pressed={tab === value}
              className={cn(
                'rounded-full px-5 py-2.5 text-sm font-bold capitalize transition-colors duration-300',
                tab === value ? 'bg-berry-500 text-cream-50' : 'text-berry-900/65',
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {tab === 'settings' ? (
        <div className="mt-8">
          <SettingsPanel
            whatsappAlerts={whatsappAlerts}
            onSaved={() => void load()}
            onSignOut={onSignedOut}
          />
        </div>
      ) : (
        <>
          {overview ? (
            <div className="mt-8">
              <OverviewStrip
                overview={overview}
                selectedDate={neededOn}
                onSelectDate={(date) => {
                  setNeededOn(date);
                  setPage(1);
                }}
              />
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label className="relative min-w-56 flex-1">
              <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-berry-900/40" />
              <span className="sr-only">Search orders</span>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value.slice(0, 60));
                  setPage(1);
                }}
                placeholder="Search name, phone or order number"
                className="w-full rounded-full border border-berry-500/15 bg-white py-3 pr-4 pl-11 text-berry-950 outline-none focus:border-berry-500"
              />
            </label>
            <button
              type="button"
              onClick={() => void load()}
              aria-label="Refresh"
              className="grid size-12 place-items-center rounded-full bg-white text-berry-900"
            >
              <RefreshCw className="size-4" />
            </button>
          </div>

          <div className="-mx-[6%] mt-4 [scrollbar-width:none] overflow-x-auto px-[6%]">
            <div className="flex w-max gap-2">
              {FILTERS.map((filter) => (
                <button
                  key={filter.value || 'all'}
                  type="button"
                  onClick={() => {
                    setStatus(filter.value);
                    setPage(1);
                  }}
                  aria-pressed={status === filter.value}
                  className={cn(
                    'rounded-full px-4 py-2 text-sm font-bold transition-colors duration-300',
                    status === filter.value
                      ? 'bg-berry-950 text-cream-50'
                      : 'bg-white text-berry-900/70',
                  )}
                >
                  {filter.label}
                  {filter.value === 'received' && newCount > 0 && status !== 'received' ? (
                    <span className="ml-1.5 rounded-full bg-berry-500 px-1.5 text-xs text-cream-50">
                      {newCount}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <p
              className="mt-6 rounded-2xl bg-berry-50 px-5 py-4 font-semibold text-berry-700"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {orders.map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => openOrder(order.id)}
                  className={cn(
                    'w-full rounded-3xl border bg-white p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_25px_50px_-35px_rgb(92_3_10/0.6)]',
                    order.status === 'received' ? 'border-berry-500/40' : 'border-transparent',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg font-bold text-berry-950">
                        {order.customerName}
                      </p>
                      <p className="text-sm text-berry-900/55">{order.orderNumber}</p>
                      {order.paymentReportedAt ? (
                        <p className="mt-1 text-xs font-bold text-emerald-700">✓ Transfer sent</p>
                      ) : null}
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1 text-xs font-bold',
                        STATUS_STYLE[order.status],
                      )}
                    >
                      {statusLabel(order.status, order.isBaked)}
                    </span>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <p className="text-sm text-berry-900/70">
                      For{' '}
                      <span className="font-semibold text-berry-950">
                        {formatShortDay(order.neededOn)}
                      </span>
                    </p>
                    <p className="font-display text-lg font-extrabold text-berry-500">
                      {order.totalKobo > 0 ? formatKobo(order.totalKobo) : 'To price'}
                      {order.totalKobo > 0 && order.hasOtherTreats ? (
                        <span className="text-xs text-berry-900/50"> +</span>
                      ) : null}
                    </p>
                  </div>
                  {order.hasVoiceNote || order.isReferred ? (
                    <div className="mt-3 flex gap-3 text-xs font-semibold text-berry-900/60">
                      {order.hasVoiceNote ? (
                        <span className="inline-flex items-center gap-1">
                          <Mic className="size-3.5" /> Voice note
                        </span>
                      ) : null}
                      {order.isReferred ? (
                        <span className="inline-flex items-center gap-1">
                          <Gift className="size-3.5" /> Referral gift
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          {orders.length === 0 && !error ? (
            <p className="mt-10 text-center text-berry-900/55">No orders here yet.</p>
          ) : null}

          {pageCount > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                aria-label="Previous page"
                className="grid size-11 place-items-center rounded-full bg-white disabled:opacity-40"
              >
                <ChevronLeft className="size-5" />
              </button>
              <p className="text-sm font-semibold text-berry-900">
                Page {page} of {pageCount}
              </p>
              <button
                type="button"
                disabled={page >= pageCount}
                onClick={() => setPage(page + 1)}
                aria-label="Next page"
                className="grid size-11 place-items-center rounded-full bg-white disabled:opacity-40"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          ) : null}
        </>
      )}

      {openOrderId ? (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <button
            type="button"
            aria-label="Close order"
            onClick={() => openOrder('')}
            className="absolute inset-0 bg-berry-950/50 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Order details"
            className="relative h-full w-full max-w-xl shadow-2xl"
          >
            <OrderDetailPanel
              key={openOrderId}
              orderId={openOrderId}
              whatsappAlerts={whatsappAlerts}
              onClose={() => openOrder('')}
              onChanged={() => void load()}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
