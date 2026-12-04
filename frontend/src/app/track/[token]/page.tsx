import type { Metadata } from 'next';
import { Suspense } from 'react';

import { PageIntro } from '@/components/layout/PageIntro';
import { TrackingView } from '@/features/tracking/TrackingView';

export const metadata: Metadata = {
  title: 'Track your order',
  description: 'See the latest on your GbemiBakes order.',
  robots: { index: false, follow: false },
};

async function TrackingContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <TrackingView token={token} />;
}

export default function TrackOrderPage({ params }: PageProps<'/track/[token]'>) {
  return (
    <>
      <PageIntro
        eyebrow="Order tracking"
        title={
          <>
            Follow your{' '}
            <span className="text-gold-sheen font-script font-bold tracking-normal">treats</span>
          </>
        }
      />
      <div className="min-h-[50vh] bg-cream-50">
        <Suspense>
          <TrackingContent params={params} />
        </Suspense>
      </div>
    </>
  );
}
