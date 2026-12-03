'use client';

import { useSyncExternalStore } from 'react';

import { PROMO } from '@/config/site';

export type PromoPhase = 'upcoming' | 'live' | 'ended';

export interface PromoCountdown {
  phase: PromoPhase;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const START = Date.parse(PROMO.startsAt);
const END = Date.parse(PROMO.endsAt);

function subscribeToClock(onTick: () => void) {
  const timer = window.setInterval(onTick, 1000);
  return () => window.clearInterval(timer);
}

const readSecond = () => Math.floor(Date.now() / 1000);
const readServerSecond = () => null;

/** Ticks once a second on the client; renders nothing time-based on the server. */
export function usePromoCountdown(): PromoCountdown | null {
  const nowInSeconds = useSyncExternalStore(subscribeToClock, readSecond, readServerSecond);
  if (nowInSeconds === null) return null;

  const now = nowInSeconds * 1000;
  const phase: PromoPhase = now < START ? 'upcoming' : now <= END ? 'live' : 'ended';
  const target = phase === 'upcoming' ? START : END;
  const remaining = Math.max(0, Math.floor((target - now) / 1000));

  return {
    phase,
    days: Math.floor(remaining / 86_400),
    hours: Math.floor((remaining % 86_400) / 3600),
    minutes: Math.floor((remaining % 3600) / 60),
    seconds: remaining % 60,
  };
}
