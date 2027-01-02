import { Layers3 } from 'lucide-react';
import { useMixedUnknownCount } from '../../../hooks/use-word-marks';
import { WordFilters } from '../../../components/word-filters';
import { useGameFilter } from '../../../context/game-filter-context';
import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { StatChips } from '../../../components/stat-chips';
import { usePlacement } from '../../../context/placement-context';
import { useAuth } from '../../../context/auth-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { cn } from '@learn-english/ui/lib/utils';
import { getBandLabel, ACHIEVEMENTS } from '@learn-english/english-contract';
import { Button } from '@learn-english/ui/components/ui/button';
import { RefreshCw, Trophy, ArrowUpLeft } from 'lucide-react';
import { activities } from '@learn-english/english-contract';
import { catalog, skillGroups } from '../../arcade/catalog';
import '../../arcade/arcade.css';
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
  const navigate = useNavigate();
  const FeaturedIcon = catalog.sentenceBuilder.icon;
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
  const [placementDismissed, setPlacementDismissed] =
    useState(isPlacementDismissed);
  const [expandedAchievementId, setExpandedAchievementId] = useState<
    string | null
  >(null);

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
      <main className="arc-hub flex flex-col gap-5">
        <header className="arc-banner">
          <div>
            <h1 className="text-4xl font-bold">מרכז המשחקים</h1>
            <p className="mt-1">
              {Object.keys(catalog).length} משחקים. בוחרים מיומנות ומתקדמים בקצב
              שלכם.
            </p>

            <button
              className="arc-random"
              onClick={() => {
                const choices = Object.values(activities);
                void navigate({
                  to: choices[Math.floor(Math.random() * choices.length)][1],
                });
              }}
            >
              הפתיעו אותי ✦
            </button>
          </div>
          <div className="arc-orbit" aria-hidden="true">
            <i>A</i>
            <i>B</i>
            <i>C</i>
            <span>✦</span>
          </div>
        </header>
        {user && !admin && !placementLoading && completedPlacement && (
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
        <section className="arc-featured" aria-label="משחק מומלץ">
          <div className="arc-featured-icon">
            <FeaturedIcon aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <small>מומלץ להתחלה</small>
            <h2>בונים משפט</h2>
            <p>תרגול קריאה וסדר מילים, בלי טיימר.</p>
          </div>
          <Link to="/games/sentence-builder" className="arc-featured-cta">
            מתחילים לשחק <ArrowUpLeft aria-hidden="true" />
          </Link>
        </section>

        <section className="arc-filter">
          <div>
            <h2 className="sr-only">עם אילו מילים נשחק?</h2>
            <WordFilters value={filter} onChange={setFilter} />
          </div>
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

        <nav className="arc-skill-navigation" aria-label="מעבר למיומנות">
          {skillGroups.map((group, index) => (
            <a key={group.title} href={'#skill-' + index}>
              {group.title}
            </a>
          ))}
        </nav>

        {skillGroups.map((group, index) => (
          <section
            className="arc-skill-group"
            key={group.title}
            id={'skill-' + index}
            aria-labelledby={'skill-heading-' + index}
          >
            <div className="arc-skill-heading">
              <div>
                <h2 id={'skill-heading-' + index}>{group.title}</h2>
                <p>{group.description}</p>
              </div>
              <span>{group.games.length} משחקים</span>
            </div>
            <div className="arc-grid">
              {group.games.map((id) => {
                const [title, to, band] = activities[id];
                const { icon: Icon, description } = catalog[id];
                return (
                  <Link key={id} to={to} className={'arc-tile hue-' + id}>
                    <div className="arc-art">
                      <Icon aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <small>{['', 'קליל', 'מאתגר', 'מתקדמים'][band]}</small>
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </div>
                    <ArrowUpLeft aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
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

        <StatChips />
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
