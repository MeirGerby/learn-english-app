import { useState } from 'react';
import { ArrowLeft, BookOpen, Check, FlaskConical } from 'lucide-react';
import type {
  GrammarFeedback,
  GrammarQuestion,
  GrammarRun,
} from '@learn-english/english-contract';
import { Back, Heading, To, Bar, useGrammar } from '../use-grammar';
export function Course() {
  const { state: s, data } = useGrammar();
  return (
    <>
      <Back />
      <Heading
        title="הווה פשוט · Present Simple"
        sub={s.done.length + ' מתוך 12 יחידות הושלמו'}
      >
        <To to="lab">
          <FlaskConical />
          נסו במעבדה
        </To>
      </Heading>
      <Bar value={Math.round((100 * s.done.length) / 12)} />
      <div className="dual block">
        {data.lessons.map((l, i) => (
          <To
            key={i}
            to={'lesson/' + i}
            cls={'listitem between ' + (s.active[i] ? 'current' : '')}
          >
            <div className="row">
              <span className="number">
                {s.done.includes(i) ? <Check /> : i + 1}
              </span>
              <div>
                <h3>{l.title}</h3>
                <small>
                  {s.active[i]
                    ? 'המשך מהנקודה האחרונה'
                    : s.done.includes(i)
                      ? 'הושלם · אפשר לתרגל שוב'
                      : l.ids.length + ' תרגילים · '}
                  <bdi>{l.example || 'ללא רמזים'}</bdi>
                </small>
              </div>
            </div>
            <ArrowLeft />
          </To>
        ))}
      </div>
    </>
  );
}
export function Lesson() {
  const { view, data, state, start, busy } = useGrammar(),
    i = Number(view.split('/')[1]),
    l = data.lessons[i];
  if (!l) return <Course />;
  return (
    <div className="study">
      <Back to="path" text="לכל השיעורים" />
      <Heading
        title={l.title}
        sub={'הווה פשוט · שיעור ' + (i + 1) + ' מתוך 12'}
      />
      <div className="card stack">
        <span className="textlink">
          <BookOpen />
          {i === 11 ? 'לפני המבחן' : 'הכלל בקצרה'}
        </span>
        <p>{l.body}</p>
        {l.example && (
          <>
            <div className="focus">
              <div className="example" dir="ltr">
                {l.example}
              </div>
              <p>{l.translation}</p>
            </div>
            <div className="round soft">
              שנו את הנושא או את צורת המשפט וראו מה משתנה.{' '}
              <To to={'lab/' + i} cls="textlink">
                להתנסות במעבדה <ArrowLeft />
              </To>
            </div>
          </>
        )}
        <div className="between">
          {state.active[i] ? (
            <To to={'quiz/' + i}>
              המשך התרגול <ArrowLeft />
            </To>
          ) : (
            <button
              className="btn"
              disabled={busy}
              onClick={() => start(l.title, l.ids, i)}
            >
              {i === 11 ? 'התחלת המבחן' : 'התחלת התרגול'} <ArrowLeft />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
function Answer({ q, run }: { q: GrammarQuestion; run: GrammarRun }) {
  const { answer, busy } = useGrammar(),
    [words] = useState(q.options),
    [picked, pick] = useState<number[]>([]),
    [text, set] = useState('');
  const submit = (v: string) => answer(q.id, v, run);
  if (q.type === 'input')
    return (
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) void submit(text);
        }}
      >
        <input
          dir="ltr"
          maxLength={250}
          required
          autoComplete="off"
          value={text}
          onChange={(e) => set(e.target.value)}
          aria-label="תשובה באנגלית"
          placeholder="Type your answer…"
        />
        <button disabled={busy || !text.trim()} className="btn">
          בדיקת תשובה
        </button>
      </form>
    );
  if (q.type === 'order')
    return (
      <>
        <div className="opts round soft" dir="ltr">
          {!picked.length && <small dir="rtl">לחצו על המילים לפי הסדר</small>}
          {picked.map((i) => (
            <button
              key={i}
              className="opt on"
              onClick={() => pick(picked.filter((j) => j !== i))}
            >
              {words[i]}
            </button>
          ))}
        </div>
        <div className="opts" dir="ltr">
          {words.map(
            (v, i) =>
              !picked.includes(i) && (
                <button
                  key={i}
                  className="opt"
                  onClick={() => pick([...picked, i])}
                >
                  {v}
                </button>
              ),
          )}
        </div>
        <button
          className="btn"
          disabled={busy || picked.length !== words.length}
          onClick={() => void submit(picked.map((i) => words[i]).join(' '))}
        >
          בדיקת תשובה
        </button>
      </>
    );
  return (
    <div className="opts" dir="ltr">
      {words.map((v, i) => (
        <button
          key={i}
          disabled={busy}
          className="opt"
          onClick={() => void submit(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
export function Feedback({ a }: { a: GrammarFeedback }) {
  return (
    <div className={'round ' + (a.ok ? 'good' : 'bad')} aria-live="polite">
      <b>{a.ok ? '✓ נכון מאוד!' : '✗ כדאי לזכור'}</b>
      <div>
        ענית <bdi>{a.value}</bdi>
      </div>
      {!a.ok && (
        <div>
          התשובה הנכונה היא <bdi>{a.solution}</bdi>
        </div>
      )}
      <div>{a.why}</div>
    </div>
  );
}
export function Quiz() {
  const { state: s, view, questions, data } = useGrammar(),
    slot = view.split('/')[1],
    run = Object.hasOwn(s.active, slot) ? s.active[slot] : undefined,
    i = run?.answers.length ?? 0;
  const [initialRun] = useState(run?.id);
  const [seen, setSeen] = useState(run?.answers.length ?? 0);
  if (!run) {
    const result = s.result;
    if (
      result &&
      (String(result.lesson ?? result.id) === slot ||
        (slot === 'practice' &&
          result.lesson == null &&
          result.id === initialRun))
    )
      return <Result />;
    return (
      <div className="card stack">
        <h2>התרגול הזה כבר אינו פעיל</h2>
        <To to="practice">לתרגולים השמורים שלי</To>
      </div>
    );
  }
  const q = questions.get(run.ids[i]),
    exam = run.lesson === 11,
    guided = run.lesson !== undefined && !exam && !i;
  if (!q)
    return (
      <>
        <Back />
        <p>השיעור הועבר לארכיון. בחרו שיעור זמין.</p>
      </>
    );
  const feedback = i > seen && !exam ? run.answers[i - 1] : undefined;
  return (
    <div className="study">
      <Back to={run.lesson == null ? 'practice' : 'path'} text="יציאה ושמירה" />
      <Heading
        title={run.title}
        sub={
          'שאלה ' +
          (feedback ? i : i + 1) +
          ' מתוך ' +
          run.ids.length +
          ' · ' +
          (exam ? 'מבחן' : guided ? 'תרגול מודרך' : 'תרגול עצמאי')
        }
      />
      <Bar value={Math.round((100 * i) / run.ids.length)} />
      <div className="card stack block">
        {feedback ? (
          <>
            <div className="example" dir="auto">
              {feedback.prompt}
            </div>
            <Feedback a={feedback} />
            <button className="btn" onClick={() => setSeen(i)}>
              לשאלה הבאה <ArrowLeft />
            </button>
          </>
        ) : (
          <>
            <b>{exam ? 'בחרו או כתבו את התשובה' : q.skill}</b>
            {q.hint && <p>{q.hint}</p>}
            <div className="example" dir="auto">
              {q.text}
            </div>
            {guided && (
              <div className="round soft">{data.lessons[run.lesson!].body}</div>
            )}
            <Answer key={run.id + ':' + i} q={q} run={run} />
          </>
        )}
      </div>
    </div>
  );
}
export function Result() {
  const {
    state: { result: r },
    start,
    busy,
  } = useGrammar();
  if (!r) return <Course />;
  const n = r.answers.filter((x) => x.ok).length;
  return (
    <div className="study">
      <Heading title="סיכום התרגול" sub={r.title} />
      <div className="card stack">
        <div className="focus">
          <h2>
            {n} מתוך {r.ids.length} תשובות נכונות
          </h2>
          <p>
            {n === r.ids.length
              ? 'מעולה! השאלות יחזרו לתרגול בהמשך.'
              : 'השאלות שטעית בהן מחכות לך בחזרה האישית.'}
          </p>
        </div>
        <div className="links">
          {r.lesson != null && r.lesson < 11 ? (
            <To to={'lesson/' + (r.lesson + 1)}>
              לשיעור הבא <ArrowLeft />
            </To>
          ) : (
            <To to="stats">להתקדמות שלי</To>
          )}
          <button
            className="btn outline"
            disabled={busy}
            onClick={() => start(r.title, r.ids, r.lesson)}
          >
            תרגול חוזר
          </button>
          <To to="path" cls="textlink">
            למסלול
          </To>
        </div>
        {r.answers.map((a, i) => (
          <div className="stack" key={i}>
            <b dir="auto">{a.prompt}</b>
            <Feedback a={a} />
          </div>
        ))}
      </div>
    </div>
  );
}
