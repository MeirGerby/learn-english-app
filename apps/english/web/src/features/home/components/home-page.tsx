import { DailyPlan } from '../../daily/daily-plan';
import { LESSONS } from '@learn-english/english-contract';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Files,
  Gamepad2,
  GraduationCap,
  MessagesSquare,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { Check, Star, ArrowLeft, Flame, NotebookPen } from 'lucide-react';
import flight from '../../../assets/flight.svg';
import book from '../../../assets/topic-0.svg';
import words from '../../../assets/topic-1.svg';
import grammar from '../../../assets/topic-2.svg';
import games from '../../../assets/topic-3.svg';
import './dashboard.css';
import { useQuery } from '@tanstack/react-query';
import { Link, type LinkProps } from '@tanstack/react-router';
import { StatChips } from '../../../components/stat-chips';
import { useAuth } from '../../../context/auth-context';
import { usePlacement } from '../../../context/placement-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useTRPC } from '../../../lib/trpc';

const STOPS = [
  {
    id: 'stories',
    to: '/stories',
    icon: BookOpen,
    title: 'סיפורי האותיות',
    description: 'מכירים את הצורה והצליל של כל אות',
  },
  {
    id: 'lessons',
    to: '/lessons',
    icon: MessagesSquare,
    title: 'שיעורי שיחה',
    description: 'מתרגלים אנגלית במצבים יומיומיים',
  },
  {
    id: 'games',
    to: '/games',
    icon: Gamepad2,
    title: 'משחקי תרגול',
    description: 'זוכרים מילים חדשות דרך משחק',
  },
  {
    id: 'placement',
    to: '/placement-test',
    icon: ClipboardCheck,
    title: 'מבחן רמה',
    description: 'מוצאים את רמת התרגול המתאימה',
  },
  {
    id: 'course',
    to: '/course',
    icon: GraduationCap,
    title: 'הקורס של הודיה',
    description: 'נכנסים לתכנים ולשיעורי הקורס',
  },
  {
    id: 'materials',
    to: '/materials',
    icon: Files,
    title: 'חומרי לימוד',
    description: 'חוזרים על החומר עם דפי עזר',
  },
] as const;

type StopId = (typeof STOPS)[number]['id'];

type NextStep = {
  // The stop on the route that this step belongs to.
  stop: StopId;
  title: string;
  action: string;
} & Pick<LinkProps, 'to' | 'params'>;

// What the student should do now: the placement test first, then the
// conversation lessons in order, then free practice in the games.
function useNextStep(): { next: NextStep | null; done: Set<StopId> } {
  const { user, admin } = useAuth();
  const { completedPlacement } = usePlacement();
  const trpc = useTRPC();
  const progress = useQuery(
    trpc.lessons.getProgress.queryOptions(undefined, {
      enabled: user !== null,
    }),
  );

  const completed = progress.data?.completed ?? [];
  const lessonIndex = LESSONS.findIndex((l) => !completed.includes(l.id));
  const done = new Set<StopId>();
  if (completedPlacement) done.add('placement');
  if (progress.data && lessonIndex === -1) done.add('lessons');

  // A visitor may have taken the test without an account; an admin never
  // needs it.
  if (!completedPlacement && !admin) {
    return {
      done,
      next: {
        stop: 'placement',
        title: 'בודקים מה הרמה שלכם',
        action: 'למבחן הרמה',
        to: '/placement-test',
      },
    };
  }

  if (user && progress.isPending) return { done, next: null };

  const lesson = user && progress.data ? LESSONS[lessonIndex] : undefined;
  if (lesson) {
    return {
      done,
      next: {
        stop: 'lessons',
        title: lesson.title,
        action: 'ממשיכים מכאן',
        to: '/lessons/$lessonId',
        params: { lessonId: lesson.id },
      },
    };
  }

  return {
    done,
    next: {
      stop: 'games',
      title: 'מתרגלים אוצר מילים',
      action: 'למשחקים',
      to: '/games',
    },
  };
}

const topics = [
  ['/stories', 'סיפורי האותיות', '26 סיפורים', book],
  ['/games/words', 'אוצר מילים', 'מילים וסימונים', words],
  ['/grammar', 'דקדוק', 'זמנים ומשפטים', grammar],
  ['/games', 'משחקים', 'תרגול בכיף', games],
] as const;
function Week({
  history,
  account,
}: {
  history: { at: number }[];
  account: string;
}) {
  const key = 'ht-goal-' + account;
  const [goal, setGoal] = useState(() => {
    try {
      return Number(localStorage.getItem(key)) || 10;
    } catch {
      return 10;
    }
  });
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today);
    day.setDate(day.getDate() - today.getDay() + i);
    return history.filter(
      (h) => new Date(h.at).toDateString() === day.toDateString(),
    ).length;
  });
  const count = days[today.getDay()];
  return (
    <section className="card week">
      <div className="line">
        <h3>השבוע שלי</h3>
        <Link className="link" to="/grammar" search={{ view: 'stats' }}>
          לכל הנתונים <ChevronLeft size={18} />
        </Link>
      </div>
      <div className="days">
        {days.map((n, i) => (
          <span key={'אבגדהוש'[i]}>
            {'אבגדהוש'[i]}
            <b
              title={n + ' תשובות'}
              aria-label={n + ' תשובות'}
              className={n ? 'done' : i === today.getDay() ? 'today' : ''}
            >
              {n ? (
                <Check size={19} />
              ) : i === today.getDay() ? (
                <Star size={17} />
              ) : null}
            </b>
          </span>
        ))}
      </div>
      <div>
        <div className="line">
          <label htmlFor="goal">יעד יומי בדקדוק</label>
          <small>
            {count} מתוך{' '}
            <select
              id="goal"
              title="יעד תשובות במכשיר הזה"
              value={goal}
              onChange={(e) => {
                setGoal(+e.target.value);
                try {
                  localStorage.setItem(key, e.target.value);
                } catch {
                  /* היעד נשמר בזיכרון בלבד */
                }
              }}
            >
              {[5, 10, 15, 20, 30].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>{' '}
            תשובות
          </small>
        </div>
        <div className="bar">
          <i style={{ width: Math.min(100, (count / goal) * 100) + '%' }} />
        </div>
        {history.length === 100 && <small>לפי 100 התשובות האחרונות</small>}
      </div>
    </section>
  );
}
export function HomePage() {
  useDocumentTitle('HighTalk | הרבה יותר מאנגלית');
  const { next, done } = useNextStep(),
    { user } = useAuth(),
    trpc = useTRPC(),
    { stats } = usePlacement();
  const progress = useQuery(
    trpc.grammar.progress.queryOptions(undefined, {
      enabled: !!user,
      refetchOnWindowFocus: 'always',
    }),
  );
  const revision = useQuery(
    trpc.grammar.revision.queryOptions(undefined, {
      enabled: !!user,
      refetchInterval: 15000,
    }),
  );
  const { refetch } = progress;
  const version = progress.data?.revision;
  useEffect(() => {
    if (
      user &&
      version != null &&
      revision.data != null &&
      revision.data > version
    )
      void refetch();
  }, [user, version, revision.data, refetch]);
  const state = user ? progress.data?.state : undefined;
  const slot = state?.last,
    run = slot ? state?.active[slot] : undefined;
  const lesson = Array.from({ length: 12 }, (_, i) => i).find(
    (i) => !state?.done.includes(i),
  );
  const started = !!run || !!state?.done.length || !!state?.history.length;
  const title =
    run?.title ??
    (started ? 'Present Simple' : (next?.title ?? 'אנגלית בקצב שלכם'));
  const pct = run
    ? (100 * run.answers.length) / run.ids.length
    : (100 * (state?.done.length ?? 0)) / 12;
  const name = user?.email.split('@')[0].split(/[._+-]/)[0];
  return (
    <main className="ht">
      <div className="line">
        <h1>
          {name ? (
            <>
              שלום, <bdi>{name}</bdi>!
            </>
          ) : (
            'ברוכים הבאים ל־HighTalk'
          )}
        </h1>
        {stats && (
          <Link className="fire" to="/games">
            <Flame size={18} />
            שיא רצף {stats.bestStreak}
          </Link>
        )}
      </div>
      <p>
        {user
          ? 'עוד קצת תרגול, ועוד צעד קדימה באנגלית.'
          : 'לומדים אנגלית עם הודיה ג׳רבי דרך סיפורים, שיחות ומשחקים.'}
      </p>
      <div className="duo">
        <section className="hero">
          <img className="art" alt="" src={flight} />
          <div>
            <span className="tag">
              <NotebookPen size={18} />
              {started
                ? 'דקדוק · ' +
                  (run
                    ? 'תרגול שמור'
                    : lesson === undefined
                      ? 'המסלול הושלם'
                      : 'שיעור ' + (lesson + 1) + ' מתוך 12')
                : 'מסלול הלמידה שלי'}
            </span>
            <h2 dir="auto">{title}</h2>
            <p>
              {run
                ? 'שאלה ' + (run.answers.length + 1) + ' מתוך ' + run.ids.length
                : started
                  ? (state?.done.length ?? 0) + ' מתוך 12 שיעורים הושלמו'
                  : 'מתחילים בצעד קטן'}
            </p>
            {started && (
              <div className="bar">
                <i style={{ width: pct + '%' }} />
              </div>
            )}
            {started ? (
              <Link
                className="btn"
                to="/grammar"
                search={{
                  view: run
                    ? 'quiz/' + slot
                    : lesson === undefined
                      ? 'path'
                      : 'lesson/' + lesson,
                }}
              >
                המשך ללמוד <ArrowLeft size={20} />
              </Link>
            ) : (
              next && (
                <Link className="btn" to={next.to} params={next.params}>
                  {next.action}
                  <ArrowLeft size={20} />
                </Link>
              )
            )}
          </div>
        </section>
        {state && user ? (
          <Week key={user.id} account={user.id} history={state.history} />
        ) : (
          <section className="card week">
            <h2>{user ? 'ההתקדמות שלי' : 'לכל אות יש סיפור'}</h2>
            <p>
              {user
                ? 'ההתקדמות תוצג כשהנתונים יהיו זמינים.'
                : 'מכירים את האותיות, מגלים את הצלילים וקוראים יחד.'}
            </p>
            {user ? (
              <Link className="link" to="/grammar" search={{ view: 'stats' }}>
                לנתוני הלמידה <ArrowLeft />
              </Link>
            ) : (
              <Link className="link" to="/stories">
                לסיפורי האותיות <ArrowLeft />
              </Link>
            )}
          </section>
        )}
      </div>
      {user && state && <DailyPlan key={user.id} state={state} />}
      <section>
        <h2>מה בא לך ללמוד?</h2>
        <div className="grid">
          {topics.map(([to, label, sub, img]) => (
            <Link key={to} to={to} className="tile">
              <div>
                <h3>{label}</h3>
                <small>{sub}</small>
              </div>
              <span className="disc">
                <ArrowLeft size={20} />
              </span>
              <img src={img} alt="" />
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="line">
          <h2>כל מסלולי הלימוד</h2>
          <Link className="link" to="/grammar" search={{ view: 'practice' }}>
            תרגולים שמורים <ChevronLeft size={18} />
          </Link>
        </div>
        <div className="card list">
          {STOPS.map(({ id, to, title: label, icon: Icon, description }) => (
            <Link key={id} to={to} className="item">
              <span className="disc">
                <Icon size={22} />
              </span>
              <span>
                {label}
                {done.has(id) && <CheckCircle2 aria-label="הושלם" size={18} />}
                <small>{next?.stop === id ? next.title : description}</small>
              </span>
              <ChevronLeft className="push" />
            </Link>
          ))}
        </div>
      </section>
      <section className="line">
        <div>
          <h3>הודיה ג׳רבי</h3>
          <p>
            מומחית לרכישת שפה והוראת אנגלית, בעלת תואר <bdi>B.Ed</bdi> בהוראת
            אנגלית.
          </p>
        </div>
        <StatChips />
      </section>
    </main>
  );
}
