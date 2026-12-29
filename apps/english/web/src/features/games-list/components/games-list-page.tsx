import { Layers3 } from 'lucide-react';
import { useMixedUnknownCount } from '../../../hooks/use-word-marks';
import { WordFilters } from '../../../components/word-filters';
import { useGameFilter } from '../../../context/game-filter-context';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { StatChips } from '../../../components/stat-chips';
import { usePlacement } from '../../../context/placement-context';
import { useAuth } from '../../../context/auth-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { cn } from '@learn-english/ui/lib/utils';
import { getBandLabel, ACHIEVEMENTS } from '@learn-english/english-contract';
import type { Band } from '@learn-english/english-contract';
import { Button } from '@learn-english/ui/components/ui/button';
import {
  Info,
  RefreshCw,
  Trophy,
  type LucideIcon,
  Layers,
  Shuffle,
  Timer,
  Puzzle,
  Keyboard,
  Blocks,
  PencilLine,
  Headphones,
} from 'lucide-react';

const ZONES: Band[] = [1, 2, 3];

const GAMES: {
  href: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  minBand: Band;
}[] = [
  // Band 1
  {
    href: '/games/flashcards',
    icon: Layers,
    title: 'כרטיסיות וחידון',
    desc: 'הפכו כרטיסיות כדי ללמוד מילים חדשות, ואז התאמנו עם חידון אמריקאי.',
    minBand: 1,
  },
  {
    href: '/games/scramble',
    icon: Shuffle,
    title: 'ערבוב מילים',
    desc: 'סדרו מחדש את האותיות המעורבבות כדי לגלות את המילה לפני שנגמרים הרמזים.',
    minBand: 1,
  },
  {
    href: '/games/speed-round',
    icon: Timer,
    title: 'סבב מהיר',
    desc: 'ענו נכון כמה שיותר מהר לפני שהזמן נגמר - חידון מהיר עם מילים ברמה שלכם.',
    minBand: 1,
  },
  // Band 2
  {
    href: '/games/word-match',
    icon: Puzzle,
    title: 'התאמת מילים',
    desc: 'התאימו כל מילה באנגלית לתרגום שלה בעברית - תרגול זיכרון והכרה.',
    minBand: 2,
  },
  {
    href: '/games/type-word',
    icon: Keyboard,
    title: 'כתבו את המילה',
    desc: 'קבלו את התרגום ואת המשפט, וכתבו את המילה באנגלית מהזיכרון.',
    minBand: 2,
  },
  {
    href: '/games/sentence-builder',
    icon: Blocks,
    title: 'בניית משפטים',
    desc: 'סדרו מילים מעורבבות כדי לבנות משפט נכון - תרגול תחביר והקשר.',
    minBand: 2,
  },
  // Band 3
  {
    href: '/games/fill-blank',
    icon: PencilLine,
    title: 'השלמת משפטים',
    desc: 'השלימו את המילה החסרה במשפט - ניבים, פעלים דו-מיליים ואוצר מילים מתקדם.',
    minBand: 3,
  },
  {
    href: '/games/listening',
    icon: Headphones,
    title: 'אתגר האזנה',
    desc: 'הקשיבו למילה או לניב וכתבו את מה ששמעתם - תרגול הבנת הנשמע.',
    minBand: 3,
  },
];

const PLACEMENT_DISMISS_KEY = 'hightalk-placement-dismissed-at';
const PLACEMENT_DISMISS_MS = 14 * 24 * 60 * 60 * 1000;

function isPlacementDismissed(): boolean {
  try {
    const raw = localStorage.getItem(PLACEMENT_DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < PLACEMENT_DISMISS_MS;
  } catch {
    return false;
  }
}

export function GamesListPage() {
  useDocumentTitle("משחקים | הודיה ג'רבי");
  const { filter, setFilter, category, setCategory } = useGameFilter();
  const mixedCount = useMixedUnknownCount();
  const mixed = category === 'mixed';
  const { user, admin } = useAuth();
  const {
    unlockedBand,
    completedPlacement,
    stats,
    loading: placementLoading,
  } = usePlacement();
  const loggedIn = !!user;
  const [placementDismissed, setPlacementDismissed] = useState(
    isPlacementDismissed,
  );
  const [expandedAchievementId, setExpandedAchievementId] = useState<
    string | null
  >(null);
  const [expandedGameHref, setExpandedGameHref] = useState<string | null>(null);

  function dismissPlacementSuggestion() {
    setPlacementDismissed(true);
    try {
      localStorage.setItem(PLACEMENT_DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  return (
    <div className="app mx-auto max-w-4xl w-full px-4 py-6">
      <main className="mt-6 flex flex-col gap-6">
        <header className="text-center">
          <h1 className="text-4xl font-bold">משחקים</h1>
          <p className="mt-1 text-muted-foreground">
            בחרו משחק לתרגול המילים ברמה שלכם.
          </p>

          {user && !admin && !placementLoading && (
            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 text-sm">
              <span>
                הרמה שלכם: <strong>{getBandLabel(unlockedBand)}</strong>
              </span>
              <Link
                to="/placement-test"
                className="inline-flex min-h-11 items-center gap-1.5 font-medium underline underline-offset-4"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                מבחן רמה מחדש
              </Link>
            </p>
          )}

          {!user && (
            <p className="mt-2 text-sm">
              <Link
                to="/login"
                search={{ redirect: '/games' }}
                className="font-bold underline underline-offset-4"
              >
                התחברו
              </Link>{' '}
              כדי לשמור את ההתקדמות שלכם
            </p>
          )}
        </header>

        {!completedPlacement &&
          !admin &&
          !placementLoading &&
          !placementDismissed && (
            <section
              aria-label="התאמת רמה"
              className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <p className="text-sm font-medium">
                רוצים שנתאים את הרמה? 24 שאלות.
              </p>
              <div className="flex items-center gap-2">
                <Link to="/placement-test">
                  <Button size="sm" className="h-10">
                    לבדיקת רמה
                  </Button>
                </Link>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-10"
                  onClick={dismissPlacementSuggestion}
                >
                  לא עכשיו
                </Button>
              </div>
            </section>
          )}

        <section className="w-full max-w-xl mx-auto text-center">
          <h2 className="font-bold mb-2">עם אילו מילים נשחק?</h2>
          <WordFilters value={filter} onChange={setFilter} />
          <button
            type="button"
            aria-pressed={mixed && filter === 'unknown'}
            className="mixed-practice"
            onClick={() => {
              setCategory('mixed');
              setFilter('unknown');
            }}
          >
            <Layers3 aria-hidden="true" />
            <span className="flex-1 text-start">
              <strong className="block">כל המילים שלא ידעתי</strong>
              <span className="text-sm">
                {mixed && filter === 'unknown'
                  ? 'בחרו משחק לתרגול משולב'
                  : 'מכל הקטגוריות הפתוחות לי'}
              </span>
            </span>
            <b>{mixedCount}</b>
          </button>
          {mixed && (
            <button
              type="button"
              className="mt-2 min-h-11 underline underline-offset-4 text-sm"
              onClick={() => setCategory('basics')}
            >
              חזרה לתרגול לפי קטגוריה
            </button>
          )}
        </section>
        <StatChips />
        <Link
          to="/grammar"
          className="block mx-auto w-full max-w-xl rounded-2xl border border-border bg-card p-4 text-start hover:border-primary"
        >
          <span className="text-sm text-muted-foreground">
            דקדוק · מסלול לימוד
          </span>
          <strong className="block text-lg">
            הווה פשוט · <bdi>Present Simple</bdi>
          </strong>
          שיעורים, מעבדת משפטים ותרגול אישי ←
        </Link>

        {ZONES.map((band) => {
          return (
            <section key={band} aria-labelledby={`zone-${band}`}>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id={`zone-${band}`} className="text-xl font-black">
                  {getBandLabel(band)}
                </h2>
                <span className="text-sm text-muted-foreground">פתוח</span>
              </div>

              <ul className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
                {GAMES.filter((game) => game.minBand === band).map((game) => {
                  const isExpanded = expandedGameHref === game.href;
                  const descId = `game-desc-${game.href}`;

                  return (
                    <li
                      key={game.href}
                      className="game-tile flight-card relative overflow-hidden transition-transform hover:-translate-y-0.5"
                    >
                      <Link
                        to={game.href}
                        className="flex min-h-36 flex-col items-center justify-center gap-2 px-3 pt-8 pb-4 text-center"
                      >
                        <span className="topic-icon" aria-hidden="true">
                          <game.icon />
                        </span>
                        <span className="text-base leading-tight font-bold">
                          {game.title}
                        </span>
                      </Link>

                      <button
                        type="button"
                        title={game.desc}
                        aria-label="מידע על המשחק"
                        aria-expanded={isExpanded}
                        aria-controls={descId}
                        onClick={() =>
                          setExpandedGameHref(isExpanded ? null : game.href)
                        }
                        className="absolute top-1 left-1 rounded-xl p-2 text-muted-foreground hover:bg-accent"
                      >
                        <Info className="size-4" />
                      </button>

                      {isExpanded && (
                        <div
                          id={descId}
                          className="border-t bg-accent px-3 py-3 text-center text-xs"
                        >
                          {game.desc}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {/* =====================================================
            USER ACHIEVEMENTS DASHBOARD
        ====================================================== */}
        {loggedIn && (
          <section className="flight-card p-5">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-secondary text-xs font-bold mb-2">
                <Trophy className="w-3.5 h-3.5" />
                <span>הישגים וניקוד</span>
              </div>

              <h2 className="text-lg sm:text-xl font-black">
                {placementLoading
                  ? 'טוען הישגים...'
                  : `ניקוד מצטבר בחשבון: ${stats?.totalScore ?? 0}`}
              </h2>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = stats?.achievements?.includes(ach.id) ?? false;
                const isExpanded = expandedAchievementId === ach.id;
                const descId = `achievement-desc-${ach.id}`;

                return (
                  <div
                    key={ach.id}
                    className="flex flex-col items-center gap-1.5 max-w-[10rem]"
                  >
                    <button
                      type="button"
                      title={ach.descHe}
                      aria-expanded={isExpanded}
                      aria-controls={descId}
                      onClick={() =>
                        setExpandedAchievementId(isExpanded ? null : ach.id)
                      }
                      className={cn(
                        'text-xs font-bold px-3.5 py-2 rounded-xl border transition-all flex items-center gap-1.5',
                        unlocked
                          ? 'bg-sun border-sun text-sun-foreground'
                          : 'bg-muted text-muted-foreground',
                        isExpanded && 'ring-2 ring-ring',
                      )}
                    >
                      <span>{ach.icon}</span>
                      <span>{ach.nameHe}</span>
                    </button>

                    {isExpanded && (
                      <div
                        id={descId}
                        className="text-[11px] text-center bg-accent p-2.5 rounded-xl border"
                      >
                        <p>{ach.descHe}</p>
                        {!unlocked &&
                          stats != null &&
                          ach.progress &&
                          (() => {
                            const { current, target } = ach.progress(stats);
                            return (
                              <span className="block mt-1 font-semibold text-teal-path">
                                התקדמות: {Math.min(current, target)} / {target}
                              </span>
                            );
                          })()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
