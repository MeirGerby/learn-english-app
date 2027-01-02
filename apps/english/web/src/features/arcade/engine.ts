import { shuffle } from '@learn-english/english-contract';
import type { WordEntryWithId as Word } from '../../lib/words';
export const letters = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '');
export const normal = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, ' ');
export function options(target: Word, pool: Word[], limit = 4) {
  const used = new Set([normal(target.word)]),
    meanings = new Set([normal(target.translation)]),
    list = [target];
  for (const w of shuffle(pool)) {
    if (used.has(normal(w.word)) || meanings.has(normal(w.translation)))
      continue;
    list.push(w);
    used.add(normal(w.word));
    meanings.add(normal(w.translation));
    if (list.length >= limit) break;
  }
  return shuffle(list);
}
export const keypad = [
  'ABC',
  'DEF',
  'GHI',
  'JKL',
  'MNO',
  'PQRS',
  'TUV',
  'WXYZ',
];
export function encode(s: string) {
  return letters(s)
    .split('')
    .map((c) => keypad.findIndex((row) => row.includes(c)) + 2)
    .join('');
}
export function board(s: string) {
  const text = letters(s),
    size = Math.max(4, Math.ceil(Math.sqrt(text.length + 5)));
  const cells = Array.from({ length: size * size }, () =>
    String.fromCharCode(65 + Math.floor(Math.random() * 26)),
  );
  const path = cells.map((_, i) => {
    const r = Math.floor(i / size),
      c = i % size;
    return r * size + (r % 2 ? size - 1 - c : c);
  });
  if (Math.random() < 0.5) path.reverse();
  const start = Math.floor(Math.random() * (path.length - text.length + 1)),
    answer = path.slice(start, start + text.length);
  answer.forEach((id, i) => {
    cells[id] = text[i];
  });
  return { cells, size, answer };
}
export function adjacent(a: number, b: number, size: number) {
  return (
    Math.abs((a % size) - (b % size)) +
      Math.abs(Math.floor(a / size) - Math.floor(b / size)) ===
    1
  );
}

// Keep punctuation attached to the word and each occurrence independently
// addressable. Repeated words are interchangeable when comparing text.
export function sentenceTokens(example: string) {
  const tokens = example.trim().split(/\s+/);
  return tokens.length >= 3 &&
    tokens.length <= 12 &&
    tokens.every((token) => /[a-z]/i.test(token))
    ? tokens
    : [];
}
export function sentenceOrderMatches(tokens: string[], order: number[]) {
  return (
    order.length === tokens.length &&
    new Set(order).size === tokens.length &&
    order.every((id, index) => tokens[id] === tokens[index])
  );
}

export function sentenceGap(word: Pick<Word, 'word' | 'example'>) {
  const target = word.word.trim();
  if (!target || !/[a-z]/i.test(target)) return null;
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp('(?<![A-Za-z])' + escaped + '(?![A-Za-z])', 'gi');
  if (!pattern.test(word.example)) return null;
  return word.example.replace(pattern, '_____');
}
