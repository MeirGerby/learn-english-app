import { LESSONS } from '@learn-english/english-contract';
import { Button } from '@learn-english/ui/components/ui/button';
import { cn } from '@learn-english/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { Link, type LinkProps } from '@tanstack/react-router';
import { StatChips } from '../../../components/stat-chips';
import { TopBar } from '../../../components/top-bar';
import { useAuth } from '../../../context/auth-context';
import { usePlacement } from '../../../context/placement-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useTRPC } from '../../../lib/trpc';

type StopId =
  | 'placement'
  | 'stories'
  | 'lessons'
  | 'games'
  | 'course'
  | 'materials';

const STOPS: {
  id: StopId;
  to: LinkProps['to'];
  icon: string;
  title: string;
}[] = [
  { id: 'placement', to: '/placement-test', icon: '📋', title: 'מבחן רמה' },
  { id: 'stories', to: '/stories', icon: '🔤', title: 'סיפורי האותיות' },
  { id: 'lessons', to: '/lessons', icon: '💬', title: 'שיעורי שיחה' },
  { id: 'games', to: '/games', icon: '🎮', title: 'משחקי תרגול' },
  { id: 'course', to: '/course', icon: '📚', title: 'הקורס של הודיה' },
  { id: 'materials', to: '/materials', icon: '📄', title: 'חומרי לימוד' },
];

type NextStep = {
  // The stop on the route that this step belongs to.
  stop: StopId;
  eyebrow: string;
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
        eyebrow: 'התחנה הראשונה',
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
        eyebrow: `שיעור שיחה ${lessonIndex + 1} מתוך ${LESSONS.length}`,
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
      eyebrow: 'התחנה הבאה',
      title: 'מתרגלים אוצר מילים',
      action: 'למשחקים',
      to: '/games',
    },
  };
}

export function HomePage() {
  useDocumentTitle("הודיה ג'רבי | מומחית לרכישת שפה והוראת אנגלית");
  const { next, done } = useNextStep();

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <TopBar />

      <main className="mt-6 flex flex-col gap-6">
        <header className="text-center">
          <h1 className="text-3xl font-black">
            ממשיכים לטוס <span aria-hidden="true">✈️</span>
          </h1>
          <p className="mt-1 text-muted-foreground">
            ללמוד אנגלית אחרת, תחנה אחרי תחנה.
          </p>
        </header>

        <StatChips />

        <section
          aria-label="הצעד הבא"
          className="min-h-44 rounded-3xl bg-[#17315a] p-5 text-white"
        >
          {next ? (
            <>
              <p className="text-sm font-medium text-[#a9d3f7]">
                {next.eyebrow}
              </p>
              <h2 className="mt-1.5 mb-4 text-xl font-bold">{next.title}</h2>
              <Button asChild className="h-13 w-full text-lg">
                <Link to={next.to} params={next.params}>
                  {next.action}
                </Link>
              </Button>
            </>
          ) : (
            <p className="py-12 text-center">טוען את המסלול שלכם...</p>
          )}
        </section>

        <nav aria-label="תחנות המסלול" className="relative py-2">
          <div
            aria-hidden="true"
            className="absolute inset-y-10 left-1/2 -translate-x-1/2 border-r-4 border-dashed border-[var(--trail)]"
          />
          <ol className="flex flex-col gap-7">
            {STOPS.map((stop, index) => {
              const isDone = done.has(stop.id);
              const isNow = next?.stop === stop.id;

              return (
                <li key={stop.id} className="relative flex justify-center">
                  <Link
                    to={stop.to}
                    aria-current={isNow ? 'step' : undefined}
                    // Zigzag: the link moves, not the full-width row.
                    className={cn(
                      'group flex flex-col items-center gap-2 rounded-2xl',
                      index % 2 === 0 ? 'translate-x-16' : '-translate-x-16',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid size-19 place-items-center rounded-full border-[6px] border-card bg-card text-3xl shadow-[0_6px_0_var(--lift)] transition-transform group-hover:scale-105',
                        isDone && 'bg-teal-path',
                        isNow &&
                          'bg-sun outline-4 outline-offset-4 outline-sun/40',
                      )}
                    >
                      {stop.icon}
                    </span>
                    <span className="flight-card rounded-xl px-3 py-1.5 text-sm font-bold">
                      {stop.title}
                      {isDone && ' ✓'}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <section className="flight-card p-5 text-center">
          <h2 className="text-xl font-black">הודיה ג'רבי</h2>
          <p className="font-bold">מומחית לרכישת שפה והוראת אנגלית</p>
          <p className="mt-2 text-sm text-muted-foreground">
            שיטת לימוד חדשנית המשלבת טכניקות מבוססות מחקר, חוויית משחק
            אינטראקטיבית ולמידה מותאמת אישית לכל רמה.
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
            <li className="rounded-full bg-secondary px-3 py-1.5">
              B.Ed בהוראת אנגלית
            </li>
            <li className="rounded-full bg-secondary px-3 py-1.5">
              ניסיון מוכח בלמידה מותאמת
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
