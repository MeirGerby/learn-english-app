import { createContext, useContext, useState } from 'react';
import { Outlet } from '@tanstack/react-router';
import type { CategoryKey } from '@learn-english/english-contract';
import type { WordFilter } from '../hooks/use-word-marks';

type GameSelection = {
  filter: WordFilter;
  setFilter: (value: WordFilter) => void;
  category: CategoryKey;
  setCategory: (value: CategoryKey) => void;
};

const GameFilterContext = createContext<GameSelection | null>(null);

export function GamesLayout() {
  const [filter, setFilter] = useState<WordFilter>('all');
  const [category, setCategory] = useState<CategoryKey>('basics');
  return (
    <GameFilterContext.Provider
      value={{ filter, setFilter, category, setCategory }}
    >
      <Outlet />
    </GameFilterContext.Provider>
  );
}

export function useGameFilter() {
  const selection = useContext(GameFilterContext);
  if (!selection) throw new Error('בחירת המילים זמינה רק באזור המשחקים');
  return selection;
}
