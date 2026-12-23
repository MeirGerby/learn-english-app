import { useEffect, useState } from 'react';
import type { CategoryKey } from '@learn-english/english-contract';
import { useGameFilter } from '../context/game-filter-context';
import { loadWords, type WordEntryWithId } from '../lib/words';
import { useWordMarks } from './use-word-marks';

const empty: WordEntryWithId[] = [];

export function useGameWords(
  categories: readonly CategoryKey[],
  round = 0,
  enabled = true,
) {
  const {
    category: selected,
    setCategory,
    filter,
    setFilter,
  } = useGameFilter();
  const category = categories.includes(selected) ? selected : categories[0];
  const [loaded, setLoaded] = useState<{
    category: CategoryKey;
    round: number;
    words: WordEntryWithId[];
  }>();

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void loadWords(category).then((words) => {
      if (!cancelled) setLoaded({ category, round, words });
    });
    return () => {
      cancelled = true;
    };
  }, [category, round, enabled]);

  const ready =
    enabled && loaded?.category === category && loaded.round === round;
  const allWords = ready ? loaded.words : empty;
  const marks = useWordMarks(category, allWords, filter);
  return {
    ...marks,
    allWords,
    category,
    setCategory,
    filter,
    setFilter,
    ready,
  };
}

// אם אין ארבע תשובות שונות, משלימים רק את האפשרויות השגויות מהקטגוריה.
export function choicePool(
  selected: WordEntryWithId[],
  allWords: WordEntryWithId[],
  field: 'word' | 'translation' = 'translation',
) {
  return new Set(selected.map((word) => word[field])).size >= 4
    ? selected
    : allWords;
}
