import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AdminApp } from '@/features/admin/AdminApp';

export const metadata: Metadata = {
  title: 'Orders',
  description: 'GbemiBakes orders.',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="min-h-dvh bg-cream-100">
      <Suspense>
        <AdminApp />
      </Suspense>
    </div>
  );
}
