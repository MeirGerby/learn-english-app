import { describe, expect, it } from 'vitest';
import {
  WORD_DATA,
  getCategoryKeysForBand,
} from '@learn-english/english-contract';
import {
  findNextHintChipId,
  isSentenceOrderCorrect,
} from './sentence-builder-grading';

function swapDuplicateChips(tokens: readonly string[]): number[] {
  const ids = tokens.map((_, i) => i);
  const byText = new Map<string, number[]>();
  tokens.forEach((token, i) => {
    const group = byText.get(token) ?? [];
    group.push(i);
    byText.set(token, group);
  });

  for (const group of byText.values()) {
    if (group.length >= 2) {
      const first = group[0];
      const last = group[group.length - 1];
      [ids[first], ids[last]] = [ids[last], ids[first]];
    }
  }

  return ids;
}

describe('isSentenceOrderCorrect', () => {
  it('accepts "the ... the" sentences with identical chips swapped', () => {
    const tokens =
      'Top performers will receive a merit increase at the end of the year.'.split(
        ' ',
      );
    // "the" appears at indices 8 and 11
    const swapped = [0, 1, 2, 3, 4, 5, 6, 7, 11, 9, 10, 8, 12];

    expect(isSentenceOrderCorrect(tokens, swapped)).toBe(true);
  });

  it('accepts "a ... a" sentences with identical chips swapped', () => {
    const tokens = 'She wrote a note on a page.'.split(' ');
    // "a" appears at indices 2 and 5
    const swapped = [0, 1, 5, 3, 4, 2, 6];

    expect(isSentenceOrderCorrect(tokens, swapped)).toBe(true);
  });

  it('rejects a genuinely wrong token order', () => {
    const tokens =
      'Top performers will receive a merit increase at the end of the year.'.split(
        ' ',
      );
    const wrong = [1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    expect(isSentenceOrderCorrect(tokens, wrong)).toBe(false);
  });

  it('rejects incomplete answers', () => {
    const tokens = 'She wrote a note.'.split(' ');
    expect(isSentenceOrderCorrect(tokens, [0, 1, 2])).toBe(false);
  });

  it('produces zero false negatives across all usable band 2+ sentences with duplicate chips swapped', () => {
    const categories = getCategoryKeysForBand(2);
    let checkedWithDuplicates = 0;

    for (const category of categories) {
      for (const entry of WORD_DATA[category]) {
        const tokens = entry.example.split(' ');
        if (tokens.length < 4 || tokens.length > 14) continue;
        if (new Set(tokens).size === tokens.length) continue;

        checkedWithDuplicates += 1;
        const swapped = swapDuplicateChips(tokens);
        expect(isSentenceOrderCorrect(tokens, swapped)).toBe(true);
      }
    }

    expect(checkedWithDuplicates).toBeGreaterThan(0);
  });
});

describe('findNextHintChipId', () => {
  it('finds an identical token in the bank even when the original chip ID was already placed', () => {
    const tokens = 'She wrote a note on a page.'.split(' ');
    // Chip 5 ("a") was placed at position 2; chip 2 ("a") is still in the bank.
    const bankIds = [2, 6];

    expect(findNextHintChipId(tokens, bankIds, 5)).toBe(2);
  });

  it('returns undefined when no matching token remains in the bank', () => {
    const tokens = 'She wrote a note.'.split(' ');
    expect(findNextHintChipId(tokens, [0, 1], 3)).toBeUndefined();
  });
});
