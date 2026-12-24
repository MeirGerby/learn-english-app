import type { CategoryKey, WordEntry } from '@learn-english/english-contract';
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

export function useWordMarks<T extends WordEntry>(
  category: CategoryKey,
  words: T[],
  filter: WordFilter,
) {
  const { user } = useAuth();
  const key = cacheKey(user?.id, category);
  const raw = useSyncExternalStore(subscribe, () =>
    snapshot(user?.id, category),
  );
  const marks = useMemo(() => parseMarks(raw), [raw]);

  function markWord(word: WordEntry, mark: WordMark) {
    storeMark(user?.id, category, wordKey(word), mark);
  }

  const statusOf = useCallback(
    (word: WordEntry): WordMark => {
      return marks[wordKey(word)] ?? 'unmarked';
    },
    [marks],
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
    temporaryOnly: isTemporary(key),
  };
}
