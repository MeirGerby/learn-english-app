import {
  WORD_DATA,
  learningDay,
  dailyKey,
  dailyCount,
  dailyGoal,
} from '@learn-english/english-contract';
import type {
  GrammarFeedback,
  GrammarState,
  GrammarAction,
} from '@learn-english/english-contract';
import { TRPCError } from '@trpc/server';
import { course, sentenceKey, type Keyed } from './grammar-content.js';
export const conflict = () =>
  new TRPCError({
    code: 'CONFLICT',
    message: 'התרגול השתנה במכשיר אחר. יש לחזור לשאלה העדכנית.',
  });
const norm = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\b(did|was|were|have|has|had)n't\b/g, '$1 not')
    .replace(/\b(i|you|we|they|he|she|it)'ll\b/g, '$1 will')
    .replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
    .replace(/\b(you|we|they)'re\b/g, '$1 are')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/\baren't\b/g, 'are not')
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ');
// קיצור דו־משמעי נבדק מול המילים בפתרון, בלי להחליף כל מופע של שייכות.
function matchesAnswer(value: string, solution: string) {
  const actual = norm(value);
  const expected = norm(solution);
  if (actual === expected) return true;
  const words = expected.split(' ');
  let index = 0;
  for (const token of actual.split(' ')) {
    if (token === words[index]) {
      index++;
      continue;
    }
    const short = /^(he|she|it)'s$|^(i|you|he|she|it|we|they)'d$/.exec(token);
    if (!short || (short[1] ?? short[2]) !== words[index]) return false;
    const auxiliaries = short[1] ? ['is', 'has'] : ['had', 'would'];
    if (!auxiliaries.includes(words[index + 1]) || index + 2 >= words.length)
      return false;
    index += 2;
  }
  return index === words.length;
}
function diagnosis(q: Keyed, v: string) {
  const a = norm(v),
    s = q.skill;
  if (!a || a === norm(q.accepted[0])) return q.why;
  if (
    /(does|does not) (he |she |it )?(plays|runs|reads|goes|likes|works|studies)/.test(
      a,
    ) ||
    (/does(n't)? .*___/i.test(q.text) && a.endsWith('s'))
  )
    return 'הוספתם סיומת פעמיים. המילה does כבר מסמנת גוף שלישי, לכן הפועל שאחריה חוזר לצורת הבסיס.';
  if (
    /^(do|does)( not)?$/.test(a) &&
    /^(do|does)( not)?$/.test(norm(q.accepted[0]))
  )
    return 'בחירת פועל העזר תלויה בנושא. עם he, she או it בוחרים does, ועם שאר כינויי הגוף בוחרים do.';
  if (s === 'כללי כתיב' && q.accepted[0].endsWith('ies'))
    return 'לפני y יש עיצור. מוחקים את ה־y ומוסיפים ies.';
  if (s === 'כללי כתיב' && q.accepted[0] === 'plays')
    return 'לפני y יש תנועה. משאירים את ה־y ומוסיפים s בלבד.';
  if (s === 'גוף שלישי' && q.accepted[0] === a + 's')
    return 'חסרה הסיומת s. הנושא הוא יחיד בגוף שלישי ומשפט החיוב דורש את הסיומת.';
  if (a.endsWith('ing') && s !== 'Present Continuous' && q.verb == null)
    return 'בחרתם בצורת ing. במשפט הזה מתארים הרגל או עובדה בהווה פשוט.';
  return q.why;
}

const dailyBank = new Map(
  Object.values(WORD_DATA)
    .flat()
    .map((w) => [dailyKey(w), w.translation]),
);
export function applyAction(
  s: GrammarState,
  a: GrammarAction,
  bank: Map<string, Keyed>,
  at = Date.now(),
): GrammarFeedback | undefined {
  if (a.action === 'readStory' || a.action === 'dailyWord') {
    const day = learningDay(at);
    const daily: NonNullable<GrammarState['daily']> = s.daily ?? {
      words: {},
      stories: {},
    };
    if (a.action === 'readStory') {
      daily.stories[a.letter] = day;
    } else {
      const correct = dailyBank.get(a.key);
      const old = daily.words[a.key];
      if (
        !correct ||
        (old?.at ?? null) !== a.previous ||
        (old && old.due > day) ||
        dailyCount(s, day) >= dailyGoal
      )
        throw conflict();
      const step = a.choice === correct ? Math.min(5, (old?.step ?? 0) + 1) : 0;
      daily.words[a.key] = {
        step,
        day,
        due: day + [0, 1, 3, 7, 14, 30][step],
        at: Math.max(at, (old?.at ?? 0) + 1),
      };
    }
    s.daily = daily;
    return;
  }
  if (a.action === 'lab') {
    s.lab = a.lab;
    return;
  }
  if (a.action === 'mark') {
    if (a.mark === 'clear') delete s.marks[a.verb];
    else s.marks[a.verb] = a.mark;
    return;
  }
  if (a.action === 'start') {
    const ids = a.lesson === undefined ? a.ids : course[a.lesson].ids;
    if (ids.some((id) => !bank.has(id) && !sentenceKey(id))) throw conflict();
    const slot = String(a.lesson ?? a.run);
    if (
      Object.values(s.active).some((run) => run.id === a.run) ||
      s.result?.id === a.run
    )
      return;
    if (a.lesson !== undefined && s.active[slot]) throw conflict();
    s.active[slot] = {
      id: a.run,
      title: a.lesson === undefined ? a.title : course[a.lesson].title,
      lesson: a.lesson,
      ids,
      answers: [],
    };
    s.last = slot;
    return;
  }
  const q = bank.get(a.question) ?? sentenceKey(a.question);
  if (!q) throw conflict();
  const slot = Object.keys(s.active).find(
    (key) => s.active[key].id === a.session,
  );
  const run = slot ? s.active[slot] : undefined;
  if (
    a.session &&
    (!run ||
      run.answers.length !== a.index ||
      run.ids[run.answers.length] !== a.question)
  )
    throw conflict();
  const ok = q.accepted.some((answer) => matchesAnswer(a.value, answer));
  if (a.board) {
    const board = a.board;
    if (
      a.session ||
      new Set(board).size !== 5 ||
      q.verb == null ||
      !board.includes(q.verb) ||
      q.id !== 'verb:' + q.verb + ':1'
    )
      throw conflict();
    if (!s.board || s.board.done.length === 5)
      s.board = { pairs: board, done: [] };
    if (
      s.board.pairs.some((v, i) => board[i] !== v) ||
      s.board.done.includes(q.verb)
    )
      throw conflict();
    if (ok) s.board.done.push(q.verb);
  }
  const guided = run?.lesson != null && run.lesson !== 11 && a.index === 0;
  const record = {
    id: q.id,
    skill: q.skill,
    prompt: q.text,
    ok,
    value: a.value,
    solution: q.accepted.join(' / '),
    why: ok ? q.why : diagnosis(q, a.value),
    at,
    guided,
  };
  const stats = (s.counts['skill:' + q.skill] ??= { total: 0, right: 0 });
  stats.total++;
  if (ok) stats.right++;
  const old = s.review[q.id];
  const step = !ok
    ? 0
    : !old
      ? 1
      : Math.min(5, old.step + Number(old.time <= at));
  if (!ok || !old || old.time <= at)
    s.review[q.id] = { step, time: at + [0, 1, 3, 7, 14, 30][step] * 86400000 };
  s.history = [record, ...s.history].slice(0, 100);
  if (run && slot) {
    run.answers.push(record);
    s.last = slot;
    if (run.answers.length === run.ids.length) {
      if (run.lesson !== undefined && !s.done.includes(run.lesson))
        s.done.push(run.lesson);
      s.result = run;
      delete s.active[slot];
      s.last = Object.keys(s.active).at(-1);
    }
  }
  return record;
}
