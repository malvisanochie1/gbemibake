'use client';

import { useSyncExternalStore } from 'react';

const subscribeNoop = () => () => {};

export function CurrentYear() {
  const year = useSyncExternalStore(
    subscribeNoop,
    () => new Date().getFullYear(),
    () => null,
  );
  return <>{year}</>;
}
