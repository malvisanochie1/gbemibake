'use client';

import { useEffect, useReducer, useRef } from 'react';

import { draftReducer, EMPTY_DRAFT, type OrderDraft } from '@/features/order/order-draft';

const STORAGE_KEY = 'gbemibakes-order-draft';

function readSavedDraft(): OrderDraft | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Partial<OrderDraft>;
    return { ...EMPTY_DRAFT, ...saved, website: '' };
  } catch {
    return null;
  }
}

/** The order survives a refresh or an accidental back-tap; storage problems are ignored. */
export function useSavedDraft() {
  const [draft, dispatch] = useReducer(draftReducer, EMPTY_DRAFT);
  const hasRestored = useRef(false);

  useEffect(() => {
    const saved = readSavedDraft();
    if (saved) dispatch({ type: 'reset', draft: saved });
    hasRestored.current = true;
  }, []);

  useEffect(() => {
    if (!hasRestored.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...draft, website: '' }));
    } catch {
      // Private browsing or full storage: the order simply isn't remembered.
    }
  }, [draft]);

  const clearSavedDraft = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clear.
    }
  };

  return { draft, dispatch, clearSavedDraft };
}
