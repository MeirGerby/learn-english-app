import type { GrammarState } from './grammar.js';
import type { Band, GameKey, WordEntry } from './types.js';
import type { ProgressSummaryOutput } from './schemas.js';
export const dailyGoal = 5;
const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jerusalem',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function learningDay(at: number) {
  return Date.parse(calendar.format(at) + 'T00:00:00Z') / 86400000;
}
export const dailyKey = (w: Pick<WordEntry, 'word' | 'translation'>) =>
  JSON.stringify([w.word.trim().toLowerCase(), w.translation.trim()]);
export function dailyCount(state: GrammarState, day: number) {
  return Object.values(state.daily?.words ?? {}).filter(
    (x) => x.day === day && x.step > 0,
  ).length;
}
export function dailyWords<T extends WordEntry>(
  pool: T[],
  mark: (w: T) => string,
  state: GrammarState,
  weak: ProgressSummaryOutput['weakWords'],
  day: number,
) {
  const difficulties = new Map(
    weak
      .filter((w) => w.timesCorrect < w.timesSeen)
      .map((w) => [dailyKey(w), 1 - w.timesCorrect / w.timesSeen]),
  );
  const choices = new Map<
    string,
    { word: T; priority: number; reason: string }
  >();
  const remaining = dailyGoal - dailyCount(state, day);
  if (remaining <= 0) return [];
  for (let i = 0; i < pool.length; i++) {
    const word = pool[(i + day * dailyGoal) % pool.length],
      key = dailyKey(word),
      last = state.daily?.words[key],
      difficulty = difficulties.get(key),
      status = mark(word);
    if (last && last.due > day) continue;
    let priority = 1,
      reason = 'מילה חדשה ברמה שלך';
    if (last?.step === 0) {
      priority = 10;
      reason = 'ננסה שוב אחרי טעות בתרגול היומי';
    } else if (difficulty) {
      priority = 7 + difficulty;
      reason = 'מילה שהייתה מאתגרת במשחקים';
    } else if (status === 'unknown') {
      priority = 6;
      reason = 'סימנת שהמילה דורשת תרגול';
    } else if (last) {
      priority = 5;
      reason = 'הגיע הזמן לבדוק מה נשאר בזיכרון';
    } else if (status === 'known') {
      priority = 0;
      reason = 'חיזוק מילה מוכרת';
    }
    // כשהמילה חוזרת בכמה קטגוריות, נשמור על צורת הכתיבה שסומנה לתרגול.
    if (status === 'unknown' && (difficulty || last?.step === 0))
      priority += 0.01;
    const previous = choices.get(key);
    if (!previous || priority > previous.priority)
      choices.set(key, { word, priority, reason });
  }
  return [...choices.values()]
    .sort((a, b) => b.priority - a.priority)
    .slice(0, remaining);
}
export function nextLetter(
  completed: string[],
  state: GrammarState,
  initial: string | undefined,
  day: number,
) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const unread = alphabet.filter(
    (c) => !completed.includes('letter-unit:' + c) && !state.daily?.stories[c],
  );
  const first = initial?.trim().charAt(0).toUpperCase();
  return first && unread.includes(first)
    ? first
    : (unread[0] ?? alphabet[day % 26]);
}
export const activities = {
  quiz: ['כרטיסיות וחידון', '/games/flashcards', 1],
  scramble: ['ערבוב מילים', '/games/scramble', 1],
  speedRound: ['סבב מהיר', '/games/speed-round', 1],
  wordMatch: ['התאמת מילים', '/games/word-match', 2],
  typeWord: ['כתבו את המילה', '/games/type-word', 2],
  sentenceBuilder: ['בניית משפטים', '/games/sentence-builder', 2],
  fillBlank: ['השלמת משפטים', '/games/fill-blank', 3],
  listening: ['אתגר האזנה', '/games/listening', 3],
} as const satisfies Record<GameKey, readonly [string, string, number]>;
export function nextGame(
  sessions: ProgressSummaryOutput['recentSessions'],
  band: Band,
  day: number,
) {
  const available = (Object.keys(activities) as GameKey[]).filter(
    (k) => activities[k][2] <= band,
  );
  const latest = new Map<GameKey, number>();
  for (const s of sessions) {
    if (available.includes(s.game) && s.totalCount > 0 && !latest.has(s.game))
      latest.set(s.game, s.correctCount / s.totalCount);
  }
  const hardest = [...latest].sort((a, b) => a[1] - b[1])[0];
  const revisit = hardest && hardest[1] < 0.8;
  const key = revisit ? hardest[0] : available[day % available.length];
  return {
    activity: activities[key],
    reason: revisit
      ? 'לחיזוק בעקבות טעויות בסבב האחרון במשחק הזה'
      : 'לגיוון ברמה שלך',
  };
}
