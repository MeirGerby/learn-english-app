import { it, expect } from 'vitest';
import { board, adjacent, letters, options, encode, normal } from './engine';
import { activities, WORD_DATA } from '@learn-english/english-contract';
it('כל משחק מקבל כתובת שונה', () => {
  expect(new Set(Object.values(activities).map((a) => a[1])).size).toBe(10);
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
