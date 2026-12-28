import { useEffect, useState } from 'react';
import {
  getCategoryKeysUpToBand,
  type CategoryKey,
} from '@learn-english/english-contract';
import { useGameFilter } from '../context/game-filter-context';
import { usePlacement } from '../context/placement-context';
import {
  type GameCategory,
  loadWords,
  type WordEntryWithId,
} from '../lib/words';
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
  const category =
    selected === 'mixed' || categories.includes(selected)
      ? selected
      : categories[0];
  const { ready, allWords } = useWordPool(category, round, enabled);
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
export function useWordPool(category: GameCategory, round = 0, enabled = true) {
  const { unlockedBand } = usePlacement();
  const [loaded, setLoaded] = useState<{
    category: GameCategory;
    band: number;
    round: number;
    words: WordEntryWithId[];
  }>();

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const pool =
      category === 'mixed'
        ? Promise.all(
            getCategoryKeysUpToBand(unlockedBand).map(async (key) =>
              (await loadWords(key)).map((word) => ({
                ...word,
                sourceCategory: key,
              })),
            ),
          ).then((groups) => groups.flat())
        : loadWords(category);
    void pool.then((words) => {
      if (!cancelled) setLoaded({ category, round, words, band: unlockedBand });
    });
    return () => {
      cancelled = true;
    };
  }, [category, round, enabled, unlockedBand]);

  const ready =
    enabled &&
    loaded?.category === category &&
    loaded.round === round &&
    loaded.band === unlockedBand;
  const allWords = ready ? loaded.words : empty;
  return { ready, allWords };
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
