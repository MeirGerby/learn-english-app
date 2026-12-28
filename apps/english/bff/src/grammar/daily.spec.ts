import { it, expect } from 'vitest';
import {
  WORD_DATA,
  emptyGrammar,
  GrammarState,
  dailyKey,
  learningDay,
  dailyWords,
  nextLetter,
  nextGame,
  dailyCount,
} from '@learn-english/english-contract';
import { applyAction } from './grammar-engine.js';
const pool = WORD_DATA.basics;
const at = Date.parse('2026-12-29T09:00:00Z'),
  day = learningDay(at);
const answer = (index: number, previous: number | null = null) => ({
  action: 'dailyWord' as const,
  key: dailyKey(pool[index]),
  choice: pool[index].translation,
  previous,
});
it('טעות משחק קודמת לסימון ידני ושתי המילים קודמות למילה חדשה', () => {
  const result = dailyWords(
    pool,
    (w) => (w === pool[0] ? 'unknown' : 'unmarked'),
    emptyGrammar(),
    [{ ...pool[1], wordId: 'sample', timesSeen: 4, timesCorrect: 1 }],
    day,
  );
  expect(result[0].word).toEqual(pool[1]);
  expect(result[1].word).toEqual(pool[0]);
  expect(result).toHaveLength(5);
});
it('חשבון ותיק נשאר שלם גם לאחר טעות, תיקון וטעינה חוזרת', () => {
  const old = emptyGrammar();
  old.done = [0, 1];
  old.marks[1] = 'known';
  const s = GrammarState.parse(old);
  applyAction(s, { ...answer(0), choice: 'טעות' }, new Map(), at);
  expect(dailyCount(s, day)).toBe(0);
  expect(dailyWords(pool, () => 'known', s, [], day)[0].word).toEqual(pool[0]);
  expect(() => applyAction(s, answer(0), new Map(), at + 1)).toThrow(
    /התרגול השתנה/,
  );
  applyAction(s, answer(0, at), new Map(), at + 2);
  expect(s.daily?.words[dailyKey(pool[0])].due).toBe(day + 1);
  expect(dailyCount(s, day)).toBe(1);
  const copy = GrammarState.parse(JSON.parse(JSON.stringify(s)));
  delete copy.daily;
  expect(copy).toEqual(old);
  expect(emptyGrammar().daily).toBeUndefined();
});
it('חמש הצלחות מסיימות את היום וחצות בישראל פותחת יום חדש', () => {
  const s = emptyGrammar();
  for (let i = 0; i < 5; i++) applyAction(s, answer(i), new Map(), at + i);
  expect(dailyWords(pool, () => 'unknown', s, [], day)).toEqual([]);
  expect(() => applyAction(s, answer(6), new Map(), at + 7)).toThrow(
    /התרגול השתנה/,
  );
  expect(learningDay(Date.parse('2026-12-29T22:00:00Z'))).toBe(day + 1);
  expect(dailyCount(s, day + 1)).toBe(0);
  applyAction(s, answer(0, at), new Map(), at + 86400000);
  expect(s.daily?.words[dailyKey(pool[0])].due).toBe(day + 4);
});
it('בחירת סיפור מכבדת גם תרגול אותיות קודם וגם קריאה שסומנה', () => {
  const s = emptyGrammar();
  expect(nextLetter([], s, 'garden', day)).toBe('G');
  applyAction(s, { action: 'readStory', letter: 'G' }, new Map(), at);
  expect(nextLetter(['letter-unit:A'], s, 'garden', day)).toBe('B');
});
it('המלצה על משחק לפי הטעויות מכבדת את הרמה הפתוחה', () => {
  const session = {
    game: 'listening' as const,
    id: 'one',
    totalCount: 10,
    correctCount: 2,
    score: 20,
    completedAt: at,
  };
  expect(nextGame([session], 1, day).activity[2]).toBe(1);
  expect(nextGame([session], 3, day).activity[1]).toBe('/games/listening');
});

it('מאפשר קריאה חוזרת ביום חדש גם אחרי סיום כל האותיות', () => {
  const s = emptyGrammar();
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    applyAction(s, { action: 'readStory', letter }, new Map(), at);
  const next = nextLetter([], s, undefined, day + 1);
  applyAction(
    s,
    { action: 'readStory', letter: next },
    new Map(),
    at + 86400000,
  );
  expect(s.daily?.stories[next]).toBe(day + 1);
  expect(Object.keys(s.daily!.stories)).toHaveLength(26);
});

it('שומר על הכתיב של המילה המסומנת גם אחרי טעות כשיש כפילות בין קטגוריות', () => {
  const state = emptyGrammar();
  const marked = pool[0],
    other = { ...marked, word: marked.word.toLowerCase() };
  applyAction(state, { ...answer(0), choice: 'טעות' }, new Map(), at);
  for (const candidates of [
    [other, marked],
    [marked, other],
  ])
    expect(
      dailyWords(
        candidates,
        (w) => (w === marked ? 'unknown' : 'unmarked'),
        state,
        [],
        day,
      )[0].word,
    ).toBe(marked);
});
