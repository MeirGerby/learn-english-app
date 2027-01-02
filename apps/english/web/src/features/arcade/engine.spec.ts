import { it, expect } from 'vitest';
import {
  board,
  adjacent,
  letters,
  options,
  encode,
  normal,
  sentenceTokens,
  sentenceOrderMatches,
  sentenceGap,
} from './engine';
import { catalog, skillGroups } from './catalog';
import { activities, WORD_DATA } from '@learn-english/english-contract';
it('כל משחק מקבל כתובת שונה', () => {
  expect(new Set(Object.values(activities).map((a) => a[1])).size).toBe(12);
});
it('בכל מילה אפשר לעבור בשביל רציף בלי לחזור על משבצת', () => {
  for (const w of Object.values(WORD_DATA).flat()) {
    const { answer, cells, size } = board(w.word);
    expect(answer.map((i) => cells[i]).join('')).toBe(letters(w.word));
    expect(new Set(answer).size).toBe(answer.length);
    expect(answer.every((n, i) => !i || adjacent(answer[i - 1], n, size))).toBe(
      true,
    );
  }
});
it('אין קפיצה בין קצות שורות', () => {
  expect(adjacent(3, 4, 4)).toBe(false);
});
it('הצפנת אותיות מתעלמת מרווחים וסימני פיסוק', () => {
  expect(encode('Cat-z!')).toBe('2289');
});
it('פתרון בלשי מתעלם מרווחים מיותרים ומגודל האותיות', () => {
  expect(normal('  Good   DAY ')).toBe('good day');
});
it('כאשר המסנן כולל מילה בודדת היא נשארת היעד ללא כפילות', () => {
  const [a, b] = WORD_DATA.basics;
  const list = options(a, [
    a,
    { ...a, word: a.word.toUpperCase() },
    { ...b, translation: a.translation },
    b,
  ]);
  expect(list).toHaveLength(2);
  expect(list).toContain(a);
});

it('כל משחק מופיע בדיוק פעם אחת בקבוצות המיומנויות', () => {
  const ids = skillGroups.flatMap((group) => [...group.games]);
  expect(ids.sort()).toEqual(Object.keys(catalog).sort());
  expect(Object.keys(catalog).sort()).toEqual(Object.keys(activities).sort());
});
it('בונה משפט עם מילים שחוזרות וסימני פיסוק', () => {
  const tokens = sentenceTokens('I think I can.');
  expect(tokens).toEqual(['I', 'think', 'I', 'can.']);
  expect(sentenceOrderMatches(tokens, [2, 1, 0, 3])).toBe(true);
  expect(sentenceOrderMatches(tokens, [0, 0, 1, 3])).toBe(false);
  expect(sentenceOrderMatches(tokens, [1, 0, 2, 3])).toBe(false);
  expect(sentenceTokens('')).toEqual([]);
});
it('פער במשפט תומך באותיות גדולות, ביטויים ומילה שלמה', () => {
  expect(sentenceGap({ word: 'hello', example: 'Hello, how are you?' })).toBe(
    '_____, how are you?',
  );
  expect(sentenceGap({ word: 'good day', example: 'Have a good day.' })).toBe(
    'Have a _____.',
  );
  expect(sentenceGap({ word: 'leg', example: 'My legs hurt.' })).toBeNull();
  expect(sentenceGap({ word: 'a+b', example: 'Try a+b now.' })).toBe(
    'Try _____ now.',
  );
  expect(sentenceGap({ word: '', example: 'Hi there.' })).toBeNull();
});
