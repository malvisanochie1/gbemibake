'use client';

import { LoaderCircle, LockKeyhole } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { BrandLogo } from '@/components/shared/BrandLogo';
import { ApiError } from '@/lib/api/http';
import { signIn } from '@/lib/api/admin.api';

export function AdminLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    setError('');
    try {
      await signIn(password);
      setPassword('');
      onSignedIn();
    } catch (signInError) {
      setError(signInError instanceof ApiError ? signInError.message : 'Could not sign in.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="grid min-h-[80vh] place-items-center px-[6%] py-28">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-[2rem] bg-white p-8 text-center shadow-[0_40px_80px_-50px_rgb(92_3_10/0.6)]"
      >
        <span className="inline-block text-3xl">
          <BrandLogo />
        </span>
        <h1 className="mt-6 font-display text-2xl font-extrabold text-berry-950">Orders</h1>
        <p className="mt-1 text-sm text-berry-900/60">Sign in to see and manage your orders.</p>
        <label className="mt-6 block text-left">
          <span className="text-sm font-semibold text-berry-950">Password</span>
          <span className="relative mt-2 block">
            <LockKeyhole className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-berry-900/40" />
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-2xl border border-berry-500/15 bg-cream-50 py-3.5 pr-4 pl-11 text-berry-950 outline-none focus:border-berry-500"
            />
          </span>
        </label>
        {error ? (
          <p className="mt-3 text-left text-sm font-semibold text-berry-700" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={isBusy}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-berry-500 px-6 py-4 font-bold text-cream-50 disabled:opacity-70"
        >
          {isBusy ? <LoaderCircle className="size-5 animate-spin" /> : null}
          Sign in
        </button>
      </form>
    </div>
  );
}
