import { MessageCircleMore } from 'lucide-react';

import type { PricePreview } from '@/features/order/order-draft';
import { PaymentDetails } from '@/features/payment/PaymentDetails';
import { formatKobo } from '@/lib/utils/format';

interface PaymentStepProps {
  preview: PricePreview;
  customerName: string;
}

/**
 * Payment comes before the order is placed. When nothing has a fixed price
 * yet, Gbemi prices it first and the customer pays from their tracking page.
 */
export function PaymentStep({ preview, customerName }: PaymentStepProps) {
  const canPayNow = preview.totalKobo > 0;

  return (
    <div>
      <h2 className="font-display text-3xl font-extrabold tracking-tight text-berry-950">
        {canPayNow ? 'Make your payment' : 'Almost done'}
      </h2>
      <p className="mt-2 text-berry-900/70">
        {canPayNow ? (
          <>
            Transfer{' '}
            <span className="font-bold text-berry-950">{formatKobo(preview.totalKobo)}</span> to the
            account below, then tap{' '}
            <span className="font-semibold">I&apos;ve made the transfer</span> to place your order.
          </>
        ) : (
          'Gbemi prices your treats personally. Place your order and she will message you the price on WhatsApp; you can pay from your tracking page once she confirms.'
        )}
      </p>

      <div className="mt-6">
        {canPayNow ? (
          <PaymentDetails
            reference={customerName.trim() || 'Your full name'}
            totalKobo={preview.totalKobo}
            hasOtherTreats={preview.hasOtherTreats}
          />
        ) : (
          <p className="flex items-start gap-3 rounded-[1.5rem] bg-gold-100 p-5 text-berry-900">
            <MessageCircleMore className="mt-0.5 size-5 shrink-0 text-berry-500" />
            No payment needed yet. You&apos;ll get your total from Gbemi first.
          </p>
        )}
      </div>
    </div>
  );
}
