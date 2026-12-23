import type { CategoryKey, WordEntry } from '@learn-english/english-contract';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../context/auth-context';

export type WordMark = 'known' | 'unknown' | 'unmarked';
export type WordFilter = WordMark | 'all';
type Marks = Record<string, Exclude<WordMark, 'unmarked'>>;

const changed = 'hightalk-word-marks';
const temporary = new Map<string, string>();

// המילים המובנות מגיעות בלי מזהה. המילה והתרגום זמינים גם כשהשרת עונה.
function wordKey(entry: WordEntry) {
  return JSON.stringify([
    entry.word.trim().toLowerCase(),
    entry.translation.trim(),
  ]);
}

function snapshot(key: string) {
  try {
    return temporary.get(key) ?? localStorage.getItem(key) ?? '{}';
  } catch {
    return '{}';
  }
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

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener('storage', notify);
  };
}

export function useWordMarks<T extends WordEntry>(
  category: CategoryKey,
  words: T[],
  filter: WordFilter,
) {
  const { user } = useAuth();
  const key = `hightalk-words:${user?.id ?? 'guest'}:${category}`;
  const raw = useSyncExternalStore(subscribe, () => snapshot(key));
  const marks = useMemo(() => parseMarks(raw), [raw]);

  function markWord(word: WordEntry, mark: WordMark) {
    const next = parseMarks(snapshot(key));
    const id = wordKey(word);
    if (mark === 'unmarked') delete next[id];
    else next[id] = mark;
    const value = JSON.stringify(next);
    try {
      localStorage.setItem(key, value);
      temporary.delete(key);
    } catch {
      temporary.set(key, value);
    }
    window.dispatchEvent(new Event(changed));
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
    temporaryOnly: temporary.has(key),
  };
}
