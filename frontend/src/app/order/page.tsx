import type { Metadata } from 'next';
import { Suspense } from 'react';

import { PageIntro } from '@/components/layout/PageIntro';
import { OrderBuilder } from '@/features/order/OrderBuilder';

export const metadata: Metadata = {
  title: 'Build your order',
  description:
    'Order fruit and cake parfaits, cakes, pies, doughnuts and snacks from GbemiBakes in a few taps, with a free handwritten note.',
  alternates: { canonical: '/order' },
  openGraph: {
    url: '/order',
    title: 'Build your order · GbemiBakes',
    description:
      'Pick your treats, choose your day and add a personal touch. Gbemi gets your order straight away.',
    images: [
      {
        url: '/opengraph-image.jpg',
        width: 1200,
        height: 630,
        alt: 'GbemiBakes fruit parfait and chocolate cake parfait in clear cups',
      },
    ],
  },
};

export default function OrderPage() {
  return (
    <>
      <PageIntro
        eyebrow="Place your order now!"
        title={
          <>
            Build your{' '}
            <span className="text-gold-sheen font-script font-bold tracking-normal">order</span>
          </>
        }
        description="Pick your treats, choose your day and add a personal touch. Gbemi gets it straight away."
      />
      <div className="bg-cream-50">
        <Suspense>
          <OrderBuilder />
        </Suspense>
      </div>
    </>
  );
}
