import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { TopBar } from '../../../components/top-bar';
import { StatChips } from '../../../components/stat-chips';
import { usePlacement } from '../../../context/placement-context';
import { useAuth } from '../../../context/auth-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { cn } from '@learn-english/ui/lib/utils';
import { getBandLabel, ACHIEVEMENTS } from '@learn-english/english-contract';
import type { Band } from '@learn-english/english-contract';
import { Lock, Info, RefreshCw, Trophy } from 'lucide-react';

const ZONES: Band[] = [1, 2, 3];

const GAMES: {
  href: string;
  icon: string;
  title: string;
  desc: string;
  minBand: Band;
}[] = [
  // Band 1
  {
    href: '/games/flashcards',
    icon: '🗂️',
    title: 'כרטיסיות וחידון',
    desc: 'הפכו כרטיסיות כדי ללמוד מילים חדשות, ואז התאמנו עם חידון אמריקאי.',
    minBand: 1,
  },
  {
    href: '/games/scramble',
    icon: '🔤',
    title: 'ערבוב מילים',
    desc: 'סדרו מחדש את האותיות המעורבבות כדי לגלות את המילה לפני שנגמרים הרמזים.',
    minBand: 1,
  },
  {
    href: '/games/speed-round',
    icon: '⏱️',
    title: 'סבב מהיר',
    desc: 'ענו נכון כמה שיותר מהר לפני שהזמן נגמר - חידון קצב, נעל קטגוריות לפי הרמה שלכם.',
    minBand: 1,
  },
  // Band 2
  {
    href: '/games/word-match',
    icon: '🧩',
    title: 'התאמת מילים',
    desc: 'התאימו כל מילה באנגלית לתרגום שלה בעברית - תרגול זיכרון והכרה.',
    minBand: 2,
  },
  {
    href: '/games/type-word',
    icon: '⌨️',
    title: 'כתבו את המילה',
    desc: 'קבלו את התרגום ואת המשפט, וכתבו את המילה באנגלית מהזיכרון.',
    minBand: 2,
  },
  {
    href: '/games/sentence-builder',
    icon: '🧱',
    title: 'בניית משפטים',
    desc: 'סדרו מילים מעורבבות כדי לבנות משפט נכון - תרגול תחביר והקשר.',
    minBand: 2,
  },
  // Band 3
  {
    href: '/games/fill-blank',
    icon: '✏️',
    title: 'השלמת משפטים',
    desc: 'השלימו את המילה החסרה במשפט - ניבים, פעלים דו-מיליים ואוצר מילים מתקדם.',
    minBand: 3,
  },
  {
    href: '/games/listening',
    icon: '🎧',
    title: 'אתגר האזנה',
    desc: 'הקשיבו למילה או לניב וכתבו את מה ששמעתם - תרגול הבנת הנשמע.',
    minBand: 3,
  },
];

export function GamesListPage() {
  useDocumentTitle("משחקים | הודיה ג'רבי");
  const { user, admin } = useAuth();
  const { unlockedBand, stats, loading: placementLoading } = usePlacement();
  const loggedIn = !!user;
  const [expandedAchievementId, setExpandedAchievementId] = useState<
    string | null
  >(null);
  const [expandedGameHref, setExpandedGameHref] = useState<string | null>(null);

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <TopBar backTo={{ href: '/', label: 'חזרה לדף הבית' }} />

      <main className="mt-6 flex flex-col gap-6">
        <header className="text-center">
          <h1 className="text-3xl font-black">משחקים</h1>
          <p className="mt-1 text-muted-foreground">כל רמה פותחת גובה חדש.</p>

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
              ועברו מבחן רמה כדי לפתוח את כל המשחקים
            </p>
          )}
        </header>

        <StatChips />

        {ZONES.map((band) => {
          const zoneLocked = !placementLoading && band > unlockedBand;

          return (
            <section key={band} aria-labelledby={`zone-${band}`}>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id={`zone-${band}`} className="text-xl font-black">
                  {getBandLabel(band)}
                </h2>
                <span className="text-sm text-muted-foreground">
                  {band === 1 ? 'פתוח לכולם' : zoneLocked ? '🔒 נעול' : 'פתוח'}
                </span>
              </div>

              <ul className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
                {GAMES.filter((game) => game.minBand === band).map((game) => {
                  const isExpanded = expandedGameHref === game.href;
                  const descId = `game-desc-${game.href}`;

                  return (
                    <li
                      key={game.href}
                      className={cn(
                        'flight-card relative overflow-hidden transition-transform',
                        zoneLocked ? 'opacity-60' : 'hover:-translate-y-0.5',
                      )}
                    >
                      <Link
                        to={game.href}
                        className="flex min-h-36 flex-col items-center justify-center gap-2 px-3 pt-8 pb-4 text-center"
                      >
                        <span className="text-4xl" aria-hidden="true">
                          {game.icon}
                        </span>
                        <span className="text-sm leading-tight font-bold">
                          {game.title}
                        </span>
                      </Link>

                      {zoneLocked && (
                        <span
                          title="נדרשת רמה גבוהה יותר"
                          className="absolute top-3 right-3"
                        >
                          <Lock className="size-4" aria-hidden="true" />
                        </span>
                      )}

                      <button
                        type="button"
                        title={game.desc}
                        aria-label={
                          zoneLocked
                            ? 'מידע על המשחק ועל הנעילה'
                            : 'מידע על המשחק'
                        }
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
                          {zoneLocked && (
                            <span className="mb-1 flex items-center justify-center gap-1 font-bold">
                              <Lock className="size-3" aria-hidden="true" />{' '}
                              נדרשת רמה גבוהה יותר
                            </span>
                          )}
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
