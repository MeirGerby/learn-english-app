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
import storybook from '../../../assets/storybook.webp';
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

export function HomePage() {
  useDocumentTitle("HIGHTALK | אנגלית עם הודיה ג'רבי");
  const { next, done } = useNextStep();
  return (
    <main className="shell home-page">
      <section className="book-hero">
        <div className="hero-copy">
          <h1>
            לומדים אנגלית
            <br />
            <span>בקצב שלכם.</span>
          </h1>
          <p>עם הודיה ג׳רבי, דרך סיפורים, שיחות ומשחקים.</p>
          <div className="hero-links">
            <Link to="/stories">
              <BookOpen size={20} />
              לסיפורי האותיות
            </Link>
            {next && (
              <Link to={next.to} params={next.params}>
                {next.action}
              </Link>
            )}
          </div>
        </div>
        <img src={storybook} alt="" fetchPriority="high" />
      </section>
      <div className="directory-heading">
        <h2>מה נלמד היום?</h2>
        <StatChips />
      </div>
      <nav aria-label="תחנות המסלול">
        <ol className="directory">
          {STOPS.map(({ id, to, title, icon: Icon, description }) => {
            const current = next?.stop === id;
            return (
              <li key={id}>
                <Link
                  to={to}
                  aria-current={current ? 'step' : undefined}
                  className="destination"
                >
                  <span className={'topic-icon ' + id}>
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <h3>
                      {title}
                      {done.has(id) && <CheckCircle2 aria-label="הושלם" />}
                    </h3>
                    <p>{current ? next.title : description}</p>
                  </div>
                  <ChevronLeft aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>
      <section className="teacher">
        <h2>הודיה ג׳רבי</h2>
        <p>
          מומחית לרכישת שפה והוראת אנגלית, בעלת תואר <bdi>B.Ed</bdi> בהוראת
          אנגלית.
        </p>
        <p>בשיעורים נשלב משחקים ותרגול אישי שמתאים לרמה שלכם.</p>
      </section>
    </main>
  );
}
