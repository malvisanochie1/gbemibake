import { useEffect } from 'react';

/**
 * Stops the page behind an open panel from scrolling, so only the panel's own
 * scrollbar shows. The page keeps its scrollbar space, so nothing jumps.
 */
export function useScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [isLocked]);
}
