import { useEffect } from 'react';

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
