import {
  getCategoryKeysUpToBand,
  type CategoryKey,
  type WordEntry,
} from '@learn-english/english-contract';
import type { GameCategory, WordEntryWithId } from '../lib/words';
import { usePlacement } from '../context/placement-context';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../context/auth-context';

import {
  snapshot,
  subscribe,
  storeMark,
  cacheKey,
  isTemporary,
  type WordMark,
} from './use-sync-marks';
export type { WordMark };
export type WordFilter = WordMark | 'all';
type Marks = Record<string, Exclude<WordMark, 'unmarked'>>;

// המילים המובנות מגיעות בלי מזהה. המילה והתרגום זמינים גם כשהשרת עונה.
function wordKey(entry: WordEntry) {
  return JSON.stringify([
    entry.word.trim().toLowerCase(),
    entry.translation.trim(),
  ]);
}

function parseMarks(raw: string): Marks {
  try {
    const data: unknown = JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const result: Marks = {};
      for (const [key, value] of Object.entries(data)) {
        if (value === 'known' || value === 'unknown') result[key] = value;
      }
      return result;
    }
  } catch {
    // נתון פגום לא ימנע את פתיחת הרשימה.
  }
  return {};
}

export function useWordMarks<T extends WordEntryWithId>(
  category: GameCategory,
  words: T[],
  filter: WordFilter,
) {
  const { user } = useAuth();
  const { unlockedBand } = usePlacement();
  const keys = useMemo(
    () =>
      category === 'mixed' ? getCategoryKeysUpToBand(unlockedBand) : [category],
    [category, unlockedBand],
  );
  const raw = useSyncExternalStore(subscribe, () =>
    JSON.stringify(keys.map((k) => snapshot(user?.id, k))),
  );
  const marks = useMemo(() => {
    const data: string[] = JSON.parse(raw);
    return new Map(keys.map((k, i) => [k, parseMarks(data[i])]));
  }, [keys, raw]);
  const source = useCallback(
    (word: WordEntryWithId): CategoryKey => word.sourceCategory ?? keys[0],
    [keys],
  );
  function markWord(word: WordEntryWithId, mark: WordMark) {
    storeMark(user?.id, source(word), wordKey(word), mark);
  }
  const statusOf = useCallback(
    (word: WordEntryWithId): WordMark =>
      marks.get(source(word))?.[wordKey(word)] ?? 'unmarked',
    [marks, source],
  );

  const counts = useMemo(() => {
    const totals = { all: words.length, known: 0, unknown: 0, unmarked: 0 };
    for (const word of words) totals[statusOf(word)]++;
    return totals;
  }, [words, statusOf]);

  const visible = useMemo(
    () =>
      filter === 'all'
        ? words
        : words.filter((word) => statusOf(word) === filter),
    [words, filter, statusOf],
  );

  return {
    visible,
    counts,
    statusOf,
    markWord,
    temporaryOnly: keys.some((k) => isTemporary(cacheKey(user?.id, k))),
  };
}

export function useMixedUnknownCount() {
  const { user } = useAuth();
  const { unlockedBand } = usePlacement();
  const raw = useSyncExternalStore(subscribe, () =>
    JSON.stringify(
      getCategoryKeysUpToBand(unlockedBand).map((k) => snapshot(user?.id, k)),
    ),
  );
  return useMemo(
    () =>
      (JSON.parse(raw) as string[]).reduce(
        (total, s) =>
          total +
          Object.values(parseMarks(s)).filter((m) => m === 'unknown').length,
        0,
      ),
    [raw],
  );
}
