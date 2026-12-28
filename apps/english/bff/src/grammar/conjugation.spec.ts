import { describe, it, expect } from 'vitest';
import {
  gapId,
  buildSentence,
  emptyGrammar,
  parseForm,
  people,
  subjectForm,
  tenses,
  verbs,
  uncommon,
} from '@learn-english/english-contract';
import { questions, sentenceKey } from './grammar-content.js';
import { applyAction } from './grammar-engine.js';
import { randomUUID } from 'node:crypto';
describe('הטיות ותרגול משפטים', () => {
  it('בונה תרגילי השלמה עם פועלי עזר לכל הפעלים', () => {
    const errors: string[] = [];
    for (let t = 0; t < 12; t++)
      for (let v = 0; v < 100; v++)
        for (let s = 0; s < 7; s++) {
          const id = gapId(s, t, v),
            q = sentenceKey(id);
          if (
            !q?.accepted[0] ||
            q.text.includes('undefined') ||
            !q.text.includes('___')
          )
            errors.push(id);
        }
    expect(errors).toEqual([]);
    expect(sentenceKey(gapId(2, 11, 7))?.accepted).toEqual([
      'will have been writing',
    ]);
    expect(sentenceKey(gapId(2, 0, 16))?.accepted).toEqual(['is']);
    expect(sentenceKey(gapId(0, 2, 16))?.accepted).toEqual(['was']);
  });
  it('בונה 25,200 צירופים תקינים במבנה לכל המילון', () => {
    const errors: string[] = [];
    const ids = new Set<string>();
    for (let s = 0; s < people.length; s++)
      for (let t = 0; t < tenses.length; t++)
        for (let v = 0; v < verbs.length; v++)
          for (let f = 0; f < 3; f++) {
            const id = subjectForm(s, t, v, f),
              q = sentenceKey(id),
              x = buildSentence(s, t, v, f);
            ids.add(id);
            if (
              !x.tail ||
              !q ||
              !q.accepted.includes(x.text) ||
              x.text.includes('undefined') ||
              x.text.includes('/') ||
              x.text.includes('  ') ||
              x.text.endsWith('?') !== (f === 2) ||
              !x.template.includes('Subject')
            )
              errors.push(id);
          }
    expect(errors).toEqual([]);
    expect(ids.size).toBe(25200);
  });
  it('משתמש בצורות חריגות ובהיפוך נכון של פועל העזר', () => {
    expect(buildSentence(2, 0, 2, 0).text).toBe(
      'She studies English every day.',
    );
    expect(buildSentence(0, 2, 16, 1).text).toBe('I was not ready yesterday.');
    expect(buildSentence(5, 5, 8, 2).text).toBe(
      'Were we running in the park at five yesterday?',
    );
    expect(buildSentence(6, 6, 3, 0).clause).toBe('They had gone');
    expect(buildSentence(3, 11, 7, 2).clause).toBe('Will he have been writing');
    expect(buildSentence(1, 10, 11, 1).clause).toBe('You will not have taken');
    expect(uncommon(34, 1)).toBe(true);
    expect(parseForm('sentence:7:11:0:1')).toBeUndefined();
    expect(parseForm('sentence:0:12:0:1')).toBeUndefined();
  });
  it('בודק תשובות מקוצרות וחלופות בשרת ושומר את החזרה', () => {
    const state = emptyGrammar();
    const answer = (question: string, value: string) =>
      applyAction(
        state,
        { action: 'answer', event: randomUUID(), question, value },
        questions,
      )?.ok;
    expect(answer('sentence:2:3:0:1', "She won't play tennis tomorrow")).toBe(
      true,
    );
    expect(answer('sentence:2:2:19:0', 'She learnt Spanish yesterday.')).toBe(
      true,
    );
    expect(
      answer('sentence:2:0:3:1', "She doesn't goes to school every day."),
    ).toBe(false);
    expect(state.review['sentence:2:0:3:1'].step).toBe(0);
    expect(
      [...questions.keys()].filter((k) => k.startsWith('person:')),
    ).toHaveLength(27);
  });
});
