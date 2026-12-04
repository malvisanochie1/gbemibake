'use client';

import { Minus, Plus } from 'lucide-react';

import { MAX_QUANTITY } from '@/features/order/order-draft';

interface QuantityStepperProps {
  label: string;
  quantity: number;
  onChange: (quantity: number) => void;
}

export function QuantityStepper({ label, quantity, onChange }: QuantityStepperProps) {
  return (
    <div
      className="flex items-center gap-1 rounded-full bg-berry-50 p-1"
      role="group"
      aria-label={`${label} quantity`}
    >
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        disabled={quantity === 0}
        aria-label={`Remove one ${label}`}
        className="grid size-10 place-items-center rounded-full bg-white text-berry-700 shadow-sm transition-transform duration-300 active:scale-90 disabled:opacity-40"
      >
        <Minus className="size-4" />
      </button>
      <output
        aria-live="polite"
        className="w-9 text-center font-display text-lg font-bold text-berry-950 tabular-nums"
      >
        {quantity}
      </output>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`Add one ${label}`}
        className="grid size-10 place-items-center rounded-full bg-berry-500 text-cream-50 shadow-sm transition-transform duration-300 active:scale-90 disabled:opacity-40"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
