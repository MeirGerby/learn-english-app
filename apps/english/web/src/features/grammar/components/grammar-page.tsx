import { useState, type CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowUpLeft,
  Blocks,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Clock3,
  FlaskConical,
  House,
  Map,
  RotateCcw,
  Shapes,
  Target,
  Zap,
} from 'lucide-react';
import type { GrammarFeedback } from '@learn-english/english-contract';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import {
  GrammarContext,
  useModel,
  useGrammar,
  To,
  Heading,
  Bar,
  colors,
} from '../use-grammar';
import { Course, Lesson, Quiz, Result } from './course';
import { Lab, Parts, Structure, Times, People } from './lab';
import { Dictionary, Practice, Review, Stats, Match } from './practice';
import { Studio, Custom } from './studio';
import art from '../clock.svg';
import '../grammar.css';
const nav = [
  ['home', 'בית', House],
  ['path', 'מסלול הלימוד', Map],
  ['lab', 'מעבדת משפטים', FlaskConical],
  ['practice', 'תרגול', Target],
  ['stats', 'התקדמות', ChartNoAxesCombined],
] as const;
const areas = [
  ['זמנים', 'Tenses', Clock3, 'times', '12 זמנים · תבניות ותרגול'],
  ['צורות הפועל', 'Verb Forms', BookOpen, 'verbs', 'מילון ותרגול של 100 פעלים'],
  [
    'חלקי הדיבר',
    'Parts of Speech',
    Shapes,
    'parts',
    '8 תפקידים של מילים במשפט',
  ],
  [
    'מבנה המשפט',
    'Sentence Structure',
    Blocks,
    'structure',
    'נושא, פועל, מושא וזמן',
  ],
] as const;
function Quick() {
  const { questions, answer, busy } = useGrammar();
  const [idx, set] = useState(0),
    [feedback, show] = useState<GrammarFeedback>();
  const q = questions.get(
    'v1:' + ['2:0', '4:0', '3:0', '5:1', '7:1', '6:0', '8:0', '1:0'][idx],
  );
  if (!q) return null;
  return (
    <aside className="card quiz">
      <div className="between">
        <div className="row">
          <Zap />
          <h3>אתגר קצר</h3>
        </div>
        <small>שאלה {idx + 1} מתוך 8</small>
      </div>
      <p>בחרו את המילה החסרה</p>
      <div className="example" dir="ltr">
        {q.text}
      </div>
      <div className="opts" dir="ltr">
        {q.options.map((v) => (
          <button
            key={v}
            disabled={busy || !!feedback}
            className={
              'opt ' +
              (feedback?.solution === v
                ? 'good'
                : feedback?.value === v
                  ? 'bad'
                  : '')
            }
            onClick={() => void answer(q.id, v).then(show)}
          >
            {v}
          </button>
        ))}
      </div>
      {feedback ? (
        <>
          <div aria-live="polite">
            <b>
              {feedback.ok
                ? 'נכון מאוד!'
                : 'התשובה היא ' + feedback.solution}{' '}
            </b>
            {feedback.why}
          </div>
          <button
            className="textlink"
            onClick={() => {
              show(undefined);
              set((idx + 1) % 8);
            }}
          >
            לשאלה הבאה <ArrowLeft />
          </button>
        </>
      ) : (
        <To to="practice" cls="textlink">
          לתרגול נוסף <ArrowLeft />
        </To>
      )}
    </aside>
  );
}
function Home() {
  const { state: s, user, data, wrong, due, last } = useGrammar();
  const n =
      last?.lesson ?? data.lessons.findIndex((_, i) => !s.done.includes(i)),
    pct = Math.round((s.done.length / 12) * 100);
  return (
    <>
      <Heading
        title="הדקדוק שלי"
        sub={
          user
            ? 'מה נלמד היום?'
            : 'התחברו כדי לתרגל ולשמור התקדמות בכל המכשירים'
        }
      >
        <To to="lab" cls="btn outline">
          <FlaskConical />
          למעבדת המשפטים
        </To>
      </Heading>
      {last && last.lesson == null && (
        <To to={'quiz/' + s.last} cls="listitem between current">
          המשך {last.title} · שאלה {last.answers.length + 1} מתוך{' '}
          {last.ids.length} ←
        </To>
      )}
      <div className="grid">
        <section className="hero">
          <img className="art" src={art} alt="" />
          <div className="copy">
            <span className="tag">
              <Map />
              מסלול הלימוד שלי · A1
            </span>
            <h2 dir="ltr">Present Simple</h2>
            <p>
              הווה פשוט ·{' '}
              {n < 0 ? 'המסלול הושלם!' : 'שיעור ' + (n + 1) + ' מתוך 12'}
            </p>
            <div className="between">
              <small>{data.lessons[n < 0 ? 11 : n].title}</small>
              <small>{pct}%</small>
            </div>
            <Bar value={pct} />
            <div className="links">
              <To
                to={s.active[n] ? 'quiz/' + n : 'lesson/' + (n < 0 ? 11 : n)}
                cls="btn lime"
              >
                {n < 0
                  ? 'חזרה למבחן'
                  : s.active[n] || s.done.length
                    ? 'המשך ללמוד'
                    : 'התחלת המסלול'}
                <ArrowLeft />
              </To>
              <To to="path" cls="textlink">
                לכל השיעורים
              </To>
            </div>
          </div>
        </section>
        <Quick />
      </div>
      <div className="section">
        <h2>תחומי הלימוד</h2>
      </div>
      <div className="tiles">
        {areas.map(([title, en, Icon, to, p], i) => (
          <div key={to} style={{ '--tone': colors[i] } as CSSProperties}>
            <To to={to} cls="tile">
              <div className="between">
                <Icon />
                <span className="arrow">
                  <ArrowUpLeft />
                </span>
              </div>
              <h3>{title}</h3>
              <bdi>{en}</bdi>
              <p>{p}</p>
            </To>
          </div>
        ))}
      </div>
      <div className="block">
        <To to="people" cls="listitem between lift">
          <strong>גופים, כינויי גוף ושייכות</strong>
          <bdi>I · me · my · mine · myself</bdi>
          <ArrowLeft />
        </To>
      </div>
      <div className="between section">
        <h2>תרגול אישי</h2>
        <To to="practice" cls="textlink">
          לכל התרגולים <ArrowLeft />
        </To>
      </div>
      <div className="dual">
        {(
          [
            [
              'review',
              'חזרה על טעויות',
              RotateCcw,
              wrong.length + ' שאלות לחיזוק',
            ],
            [
              'daily',
              'החזרה היומית',
              CalendarDays,
              due.length + ' שאלות להיום',
            ],
          ] as const
        ).map(([to, t, Icon, p]) => (
          <To key={to} to={to} cls="card quick lift">
            <span className="number">
              <Icon />
            </span>
            <div className="grow">
              <h3>{t}</h3>
              <small>{p}</small>
            </div>
            <ArrowLeft />
          </To>
        ))}
      </div>
      {data.custom.length > 0 && <h2 className="section">שיעורים מהסטודיו</h2>}
      <div className="stack">
        {data.custom.map((c) => (
          <To to={'custom/' + c.id} key={c.id} cls="listitem between">
            {c.title}
            <ArrowLeft />
          </To>
        ))}
      </div>
    </>
  );
}
const pages: Record<string, React.ComponentType> = {
  home: Home,
  path: Course,
  lesson: Lesson,
  quiz: Quiz,
  result: Result,
  lab: Lab,
  parts: Parts,
  structure: Structure,
  times: Times,
  people: People,
  practice: Practice,
  verbs: Dictionary,
  review: Review,
  daily: Review,
  stats: Stats,
  match: Match,
  studio: Studio,
  custom: Custom,
};
export function GrammarPage() {
  useDocumentTitle('דקדוק באנגלית | HighTalk');
  const model = useModel(),
    { user, admin, view, loading, failed, error, sync } = model;
  const name = view.split('/')[0],
    Page =
      Object.hasOwn(pages, name) && (name !== 'studio' || admin)
        ? pages[name]
        : Home;
  const selected = [
    'lesson',
    'times',
    'parts',
    'structure',
    'verbs',
    'custom',
  ].includes(name)
    ? 'path'
    : ['quiz', 'result', 'match', 'review', 'daily'].includes(name)
      ? 'practice'
      : name;
  return (
    <GrammarContext.Provider value={model}>
      <div className="grammar" dir="rtl">
        <header>
          <div className="wrap">
            <Link className="brand" to="/">
              <b dir="ltr">Aa</b> HIGHTALK
            </Link>
            <nav aria-label="אזור הדקדוק">
              {nav.map(([to, t, Icon]) => (
                <To key={to} to={to} cls={selected === to ? 'on' : ''}>
                  <Icon />
                  {t}
                </To>
              ))}
            </nav>
            <div className="profile row">
              <small className="sync" role="status">
                {sync}
              </small>
              {user ? (
                <Link to="/account" className="avatar" aria-label="חשבון">
                  {user.email.charAt(0).toUpperCase()}
                </Link>
              ) : (
                <Link to="/login" search={{ redirect: '/grammar' }}>
                  התחברות
                </Link>
              )}
            </div>
          </div>
        </header>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <main>
          {loading ? (
            <p>טוען את מסלול הלמידה…</p>
          ) : failed ? (
            <div className="card">
              <h2>לא ניתן לטעון את אזור הדקדוק</h2>
              <button className="btn" onClick={() => location.reload()}>
                ניסיון נוסף
              </button>
            </div>
          ) : (
            <Page key={(user?.id ?? 'guest') + view} />
          )}
        </main>
        <footer className="between">
          <Link to="/">→ חזרה לאתר</Link>
          {admin && (
            <To to="studio" cls="textlink">
              סטודיו למורה ←
            </To>
          )}
        </footer>
      </div>
    </GrammarContext.Provider>
  );
}
