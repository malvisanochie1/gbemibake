import type { OrderStatus } from '@/lib/api/orders.api';

/** Cakes, pies, doughnuts and snacks are baked; parfaits are made fresh, not baked. */
export const kitchenLabel = (isBaked: boolean) => (isBaked ? 'Baking' : 'Preparing');

export function statusLabel(status: OrderStatus, isBaked: boolean): string {
  switch (status) {
    case 'received':
      return 'New';
    case 'confirmed':
      return 'Confirmed';
    case 'preparing':
      return kitchenLabel(isBaked);
    case 'ready':
      return 'Ready';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
  }
}

export const STATUS_STYLE: Record<OrderStatus, string> = {
  received: 'bg-berry-500 text-cream-50',
  confirmed: 'bg-gold-300 text-berry-950',
  preparing: 'bg-gold-100 text-berry-900',
  ready: 'bg-berry-100 text-berry-800',
  delivered: 'bg-berry-950 text-cream-50',
  cancelled: 'bg-berry-900/10 text-berry-900/60',
};

export const STATUS_FLOW: OrderStatus[] = [
  'received',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
];
