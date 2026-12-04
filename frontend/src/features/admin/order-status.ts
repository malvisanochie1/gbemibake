import type { OrderStatus } from '@/lib/api/orders.api';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'New',
  confirmed: 'Confirmed',
  baking: 'Baking',
  ready: 'Ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const STATUS_STYLE: Record<OrderStatus, string> = {
  received: 'bg-berry-500 text-cream-50',
  confirmed: 'bg-gold-300 text-berry-950',
  baking: 'bg-gold-100 text-berry-900',
  ready: 'bg-berry-100 text-berry-800',
  delivered: 'bg-berry-950 text-cream-50',
  cancelled: 'bg-berry-900/10 text-berry-900/60',
};

export const STATUS_FLOW: OrderStatus[] = ['received', 'confirmed', 'baking', 'ready', 'delivered'];
