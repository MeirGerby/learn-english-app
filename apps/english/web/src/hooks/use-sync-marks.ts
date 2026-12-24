import {
  getCategoryKeys,
  type CategoryKey,
} from '@learn-english/english-contract';
import { createContext, useEffect, useState } from 'react';
import { trpcClient } from '../lib/trpc';

export const SyncStatus = createContext('');
export type WordMark = 'known' | 'unknown' | 'unmarked';
type Changes = Record<string, WordMark>;
const changed = 'hightalk-word-marks';
const queued = 'hightalk-marks-queued';
const temporary = new Map<string, string>();

function legacy(user: string, category: CategoryKey) {
  return 'hightalk-words:' + user + ':' + category;
}
export function cacheKey(user: string | undefined, category: CategoryKey) {
  return user
    ? 'hightalk-sync:' + user + ':' + category
    : legacy('guest', category);
}
function read(key: string) {
  try {
    return temporary.get(key) ?? localStorage.getItem(key);
  } catch {
    return temporary.get(key) ?? null;
  }
}
function save(key: string, value: string) {
  if (read(key) === value) return;
  try {
    localStorage.setItem(key, value);
    temporary.delete(key);
  } catch {
    temporary.set(key, value);
  }
}
export function isTemporary(key: string) {
  return temporary.has(key) || temporary.has(key + ':pending');
}
export function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener('storage', notify);
  };
}
export function snapshot(user: string | undefined, category: CategoryKey) {
  return (
    read(cacheKey(user, category)) ??
    read(legacy(user ?? 'guest', category)) ??
    '{}'
  );
}
function pending(key: string): Changes {
  const raw = read(key + ':pending');
  return raw ? JSON.parse(raw) : {};
}

export function storeMark(
  user: string | undefined,
  category: CategoryKey,
  id: string,
  mark: WordMark,
) {
  const key = cacheKey(user, category);
  const next: Changes = JSON.parse(snapshot(user, category));
  if (user)
    save(key + ':pending', JSON.stringify({ ...pending(key), [id]: mark }));
  if (mark === 'unmarked') delete next[id];
  else next[id] = mark;
  save(key, JSON.stringify(next));
  window.dispatchEvent(new Event(changed));
  if (user) window.dispatchEvent(new Event(queued));
}

// המקור נשאר כגיבוי. המכשיר מייבא אותו פעם אחת, גם מקטגוריות שלא נפתחו עדיין.
async function sync(userId: string, active: () => boolean) {
  for (const category of getCategoryKeys()) {
    if (!active()) return;
    const key = cacheKey(userId, category);
    const source = read(legacy(userId, category));
    if (source && !read(key + ':imported')) {
      const marks: Changes = JSON.parse(source);
      if (Object.keys(marks).length)
        await trpcClient.words.updateMarks.mutate({
          userId,
          category,
          marks,
          initial: true,
        });
      save(key + ':imported', '1');
    }
    if (!active()) return;
    const marks = pending(key);
    if (!Object.keys(marks).length) continue;
    await trpcClient.words.updateMarks.mutate({
      userId,
      category,
      marks,
      initial: false,
    });
    const remaining = pending(key);
    for (const [id, v] of Object.entries(marks))
      if (remaining[id] === v) delete remaining[id];
    save(key + ':pending', JSON.stringify(remaining));
  }
  if (!active()) return;
  const rows = await trpcClient.words.marks.query({ userId });
  if (!active()) return;
  for (const category of getCategoryKeys()) {
    const row = rows.find((r) => r.category === category);
    if (!row) continue;
    const key = cacheKey(userId, category);
    const combined = { ...row.marks, ...pending(key) };
    const visible = Object.fromEntries(
      Object.entries(combined)
        .filter(([, v]) => v !== 'unmarked')
        .sort(([a], [b]) => a.localeCompare(b)),
    );
    save(key, JSON.stringify(visible));
  }
  window.dispatchEvent(new Event(changed));
}

export function useSyncMarks(userId?: string) {
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!userId) {
      setStatus('');
      return;
    }
    let alive = true,
      running = false,
      repeat = false;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      if (!alive) return;
      if (running) {
        repeat = true;
        return;
      }
      running = true;
      try {
        const task = () => sync(userId, () => alive);
        if (navigator.locks)
          await navigator.locks.request('word-sync:' + userId, task);
        else await task();
        if (alive) setStatus('הסימונים מסונכרנים עם החשבון');
      } catch {
        if (alive) setStatus('הסנכרון ממתין לחיבור לשרת');
      } finally {
        running = false;
        if (repeat && alive) {
          repeat = false;
          void run();
        }
      }
    };
    const schedule = () => {
      setStatus('מסנכרן סימונים…');
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 250);
    };
    const refresh = () => {
      if (!document.hidden) void run();
    };
    const interval = setInterval(refresh, 30000);
    window.addEventListener(queued, schedule);
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    schedule();
    return () => {
      alive = false;
      clearInterval(interval);
      clearTimeout(timer);
      window.removeEventListener(queued, schedule);
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId]);
  return status;
}
