'use client';

import { LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { AdminDashboard } from '@/features/admin/AdminDashboard';
import { AdminLogin } from '@/features/admin/AdminLogin';
import { fetchAdminSession, signOut } from '@/lib/api/admin.api';

type SessionState =
  | { status: 'checking' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; whatsappAlerts: string };

export function AdminApp() {
  const [session, setSession] = useState<SessionState>({ status: 'checking' });

  const checkSession = useCallback(async () => {
    try {
      const current = await fetchAdminSession();
      setSession({ status: 'signed-in', whatsappAlerts: current.whatsappAlerts ?? 'off' });
    } catch {
      setSession({ status: 'signed-out' });
    }
  }, []);

  useEffect(() => {
    fetchAdminSession()
      .then((current) =>
        setSession({ status: 'signed-in', whatsappAlerts: current.whatsappAlerts ?? 'off' }),
      )
      .catch(() => setSession({ status: 'signed-out' }));
  }, []);

  if (session.status === 'checking') {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <LoaderCircle className="size-8 animate-spin text-berry-500" />
      </div>
    );
  }

  if (session.status === 'signed-out') {
    return <AdminLogin onSignedIn={() => void checkSession()} />;
  }

  return (
    <AdminDashboard
      whatsappAlerts={session.whatsappAlerts}
      onSessionExpired={() => setSession({ status: 'signed-out' })}
      onSignedOut={() => {
        void signOut().finally(() => setSession({ status: 'signed-out' }));
      }}
    />
  );
}
