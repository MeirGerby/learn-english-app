import { useEffect, useRef } from 'react';

export function useActiveRound(active: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    if (active) {
      root.dataset.activeRound = 'true';
    } else {
      delete root.dataset.activeRound;
    }
    return () => {
      delete root.dataset.activeRound;
    };
  }, [active]);
}

export function useRoundFocus<T extends HTMLElement>(
  key: unknown,
  active = true,
) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (active && !document.querySelector('[role="dialog"]'))
      ref.current?.focus();
  }, [key, active]);
  return ref;
}
