import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  emptyGrammar,
  GrammarState,
  verbs,
} from '@learn-english/english-contract';
import { course, questions, studentQuestion } from './grammar-content.js';
import { applyAction } from './grammar-engine.js';
describe('תרגול דקדוק', () => {
  it('מפרסם שאלות בלי פתרון או הסבר', () => {
    for (const q of questions.values()) {
      const publicQ = studentQuestion(q);
      expect(publicQ).not.toHaveProperty('accepted');
      expect(publicQ).not.toHaveProperty('why');
      expect(q.accepted[0]).toBeTruthy();
      expect(
        q.type !== 'choice' || publicQ.options.includes(q.accepted[0]),
      ).toBe(true);
    }
    expect(verbs).toHaveLength(100);
  });
  it('שומר את כל 12 היחידות ומשלים שיעור רק אחרי שאלה אחרונה', () => {
    const s = emptyGrammar();
    expect(course).toHaveLength(12);
    course.forEach((l, i) => {
      const session = randomUUID();
      applyAction(
        s,
        {
          action: 'start',
          run: session,
          lesson: i,
          title: 'בדיקה',
          ids: ['לא רלוונטי'],
        },
        questions,
      );
      l.ids.forEach((id, index) => {
        expect(s.done).not.toContain(i);
        const v = questions.get(id)!.accepted[0].replace('does not', "doesn't");
        const a = {
          action: 'answer' as const,
          session,
          event: randomUUID(),
          index,
          value: v,
          question: id,
        };
        expect(applyAction(s, a, questions)?.ok).toBe(true);
        expect(() => applyAction(s, a, questions)).toThrow(/התרגול השתנה/);
      });
      expect(s.done).toContain(i);
    });
    expect(GrammarState.parse(s).history).toHaveLength(44);
  });
  it('חזרה מוקדמת אינה מקדמת שליטה וטעות חוזרת לתור', () => {
    const s = emptyGrammar(),
      question = 'v1:2:0',
      attempt = (value: string, at: number) =>
        applyAction(
          s,
          { action: 'answer', question, event: randomUUID(), value },
          questions,
          at,
        );
    attempt('plays', 0);
    attempt('plays', 1000);
    expect(s.review[question]).toEqual({ step: 1, time: 86400000 });
    attempt('plays', 86400000);
    expect(s.review[question].step).toBe(2);
    attempt('play', 86400001);
    expect(s.review[question].step).toBe(0);
  });
  it('מאפשר תשובות חלופיות ושומר בנפרד סימונים של פעלים', () => {
    const s = emptyGrammar();
    for (const value of ['learnt', 'learned'])
      expect(
        applyAction(
          s,
          {
            action: 'answer',
            question: 'verb:19:2',
            event: randomUUID(),
            value,
          },
          questions,
        )?.ok,
      ).toBe(true);
    applyAction(s, { action: 'mark', verb: 2, mark: 'known' }, questions);
    applyAction(s, { action: 'mark', verb: 3, mark: 'unknown' }, questions);
    applyAction(s, { action: 'mark', verb: 2, mark: 'clear' }, questions);
    expect(s.marks).toEqual({ 3: 'unknown' });
  });
});
