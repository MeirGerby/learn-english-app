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

  it.each([
    ["She's studying English right now.", true],
    ['She’s studying English right now!', true],
    ["She's study English right now.", false],
    ["He's studying English right now.", false],
    ['She has studying English right now.', false],
    ['She is studying English right now.', true],
  ] as const)('בודק את התשובה %s', (value, ok) => {
    expect(
      applyAction(
        emptyGrammar(),
        {
          action: 'answer',
          question: 'sentence:2:1:2:0',
          event: randomUUID(),
          value,
        },
        questions,
      )?.ok,
    ).toBe(ok);
  });

  it.each([
    ['She’s already finished.', 'She has already finished.', true],
    ['I’d studied before lunch.', 'I had studied before lunch.', true],
    ["I'd like tea.", 'I would like tea.', true],
    ["She's ready.", 'She was ready.', false],
    ["It's red.", 'Its red.', false],
  ] as const)('מבחין בין קיצורים לפי ההקשר %s', (value, solution, ok) => {
    const question = course[0].ids[0];
    const bank = new Map(questions);
    bank.set(question, { ...questions.get(question)!, accepted: [solution] });
    expect(
      applyAction(
        emptyGrammar(),
        { action: 'answer', question, event: randomUUID(), value },
        bank,
      )?.ok,
    ).toBe(ok);
  });
  it('שומר תרגול ישן ושני תרגולים חדשים גם אחרי טעינה וסיום במכשיר אחר', () => {
    const saved = emptyGrammar();
    const ids = course[0].ids.slice(0, 2);
    const legacy = randomUUID();
    saved.active.practice = { id: legacy, title: 'ישן', ids, answers: [] };
    saved.last = 'practice';
    saved.done = [1, 2];
    saved.marks[3] = 'known';
    saved.board = { pairs: [1, 2, 3, 4, 5], done: [2] };
    const answer = (session: string, index: number) => ({
      action: 'answer' as const,
      session,
      index,
      event: randomUUID(),
      question: ids[index],
      value: questions.get(ids[index])!.accepted[0],
    });
    applyAction(saved, answer(legacy, 0), questions);
    const reload = (state: typeof saved) =>
      GrammarState.parse(JSON.parse(JSON.stringify(state)));
    const state = reload(saved);
    const first = randomUUID(),
      second = randomUUID();
    for (const run of [first, second]) {
      applyAction(
        state,
        { action: 'start', run, title: 'תרגול', ids },
        questions,
      );
      applyAction(state, answer(run, 0), questions);
    }
    const next = reload(state);
    expect(next.active.practice).toEqual(saved.active.practice);
    expect(next.active[first].answers).toHaveLength(1);
    expect(() => applyAction(next, answer(first, 0), questions)).toThrow(
      /התרגול השתנה/,
    );
    applyAction(next, answer(first, 1), questions);
    expect(next.active[first]).toBeUndefined();
    expect(next.active[second]).toEqual(state.active[second]);
    expect(next.active.practice).toEqual(saved.active.practice);
    applyAction(next, answer(legacy, 1), questions);
    expect(next.result?.id).toBe(legacy);
    expect(next.active[second]).toEqual(state.active[second]);
    expect(next.done).toEqual(saved.done);
    expect(next.marks).toEqual(saved.marks);
    expect(next.board).toEqual(saved.board);
    expect(next.history).toContainEqual(saved.history[0]);
    expect(next.history).toHaveLength(5);
  });
});
