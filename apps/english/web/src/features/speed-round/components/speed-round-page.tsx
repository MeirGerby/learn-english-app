import { BackLink } from '../../../components/top-bar';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { GameHeader } from '../../../components/game-header';
import { CategorySelect } from '../../../components/category-select';
import { EmptyGameState } from '../../../components/empty-game-state';
import { BandBadge } from '../../../components/band-badge';
import { useGameScore } from '../../../hooks/use-game-score';
import { usePlacement } from '../../../context/placement-context';
import { WordFilters } from '../../../components/word-filters';
import { useGameWords, choicePool } from '../../../hooks/use-game-words';
import type { WordEntryWithId } from '../../../lib/words';
import { recordAnswer, recordGameCompleted } from '../../../lib/user-stats';
import { Button } from '@learn-english/ui/components/ui/button';
import { Progress } from '@learn-english/ui/components/ui/progress';
import { cn } from '@learn-english/ui/lib/utils';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useActiveRound, useRoundFocus } from '../../../hooks/use-active-round';
import {
  getCategoryKeys,
  getCategoryBand,
  getCategoryKeysUpToBand,
  shuffle,
  pickDistractors,
} from '@learn-english/english-contract';
import type { GameCategory } from '../../../lib/words';

const ROUND_SIZE = 12;
const POINTS_PER_CORRECT = 15;
const TIMED_OPTIONS = [6, 15, 30, 60] as const;
type TimedSeconds = (typeof TIMED_OPTIONS)[number];
const TIMING_STORAGE_KEY = 'hightalk-speed-round-timing';

interface TimingPreference {
  timed: boolean;
  seconds: TimedSeconds;
}

function loadTimingPreference(): TimingPreference {
  try {
    const raw = localStorage.getItem(TIMING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TimingPreference>;
      const seconds = TIMED_OPTIONS.includes(parsed.seconds as TimedSeconds)
        ? (parsed.seconds as TimedSeconds)
        : 15;
      return { timed: parsed.timed === true, seconds };
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return { timed: false, seconds: 15 };
}

function saveTimingPreference(pref: TimingPreference) {
  try {
    localStorage.setItem(TIMING_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

// Speed Round spans every band's categories, not just one tier - per
// earlier user request for more variety as a fast-recall drill.
const CATEGORIES = getCategoryKeys();

export function SpeedRoundPage() {
  useDocumentTitle('סבב מהיר');
  const { score, streak, recordLocal } = useGameScore('speedRound');
  const { unlockedBand } = usePlacement();
  const unlockedCategories = getCategoryKeysUpToBand(unlockedBand);
  const [loading, setLoading] = useState(true);
  const [timingPref, setTimingPref] =
    useState<TimingPreference>(loadTimingPreference);
  const [roundStarted, setRoundStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const [pool, setPool] = useState<WordEntryWithId[]>([]);
  const [order, setOrder] = useState<WordEntryWithId[]>([]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedWords, setMissedWords] = useState<WordEntryWithId[]>([]);
  const [options, setOptions] = useState<WordEntryWithId[]>([]);
  const [answered, setAnswered] = useState<WordEntryWithId | null>(null);
  const [feedback, setFeedback] = useState<{
    text: string;
    color: string;
  } | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  const {
    category,
    setCategory,
    filter,
    setFilter,
    counts,
    visible: words,
    ready,
    allWords,
  } = useGameWords(unlockedCategories, roundKey);
  const [listOpen, setListOpen] = useState(false);
  const answeringRef = useRef(false);
  const pendingPracticeRef = useRef<{
    category: GameCategory;
    words: WordEntryWithId[];
  } | null>(null);
  const roundStartRef = useRef(0);
  const resultsRef = useRoundFocus<HTMLHeadingElement>(
    showResults,
    showResults,
  );

  function updateTimingPref(next: TimingPreference) {
    setTimingPref(next);
    saveTimingPreference(next);
  }

  // שינויים בסימונים מעדכנים את המונים, אך רשימת השאלות נשמרת עד לסבב הבא.
  const activeSelection = useRef<string | null>(null);
  const selection = JSON.stringify([category, filter, roundKey]);
  useEffect(() => {
    if (activeSelection.current === selection) return;
    activeSelection.current = null;
    if (!ready) {
      setLoading(true);
      return;
    }
    let nextOrder: WordEntryWithId[];
    if (
      pendingPracticeRef.current &&
      pendingPracticeRef.current.category === category
    ) {
      nextOrder = shuffle(pendingPracticeRef.current.words);
    } else {
      nextOrder = shuffle(words).slice(0, Math.min(ROUND_SIZE, words.length));
    }
    pendingPracticeRef.current = null;
    const choices = choicePool(words, allWords);
    setPool(choices);
    setOrder(nextOrder);
    setIndex(0);
    setCorrectCount(0);
    setMissedWords([]);
    setShowResults(false);
    setRoundStarted(false);
    setPaused(false);
    setLoading(false);
    if (nextOrder.length) startQuestion(nextOrder[0], choices);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, selection, words, ready, allWords]);

  function buildOptions(current: WordEntryWithId, words: WordEntryWithId[]) {
    const wrong = pickDistractors(words, current, 3);
    return shuffle([current, ...wrong]);
  }

  function startQuestion(word: WordEntryWithId, words: WordEntryWithId[]) {
    answeringRef.current = false;
    setAnswered(null);
    setFeedback(null);
    setPaused(false);
    setOptions(buildOptions(word, words));
    setRemainingMs(timingPref.seconds * 1000);
  }

  const current = order[index];
  const active = roundStarted && !loading && !showResults && !!current;
  useActiveRound(active);
  const promptRef = useRoundFocus<HTMLHeadingElement>(
    index,
    active && !answered,
  );
  const feedbackRef = useRoundFocus<HTMLParagraphElement>(
    feedback,
    active && !!feedback,
  );
  const readRemaining = useEffectEvent(() => remainingMs);
  const onTimeout = useEffectEvent(handleTimeout);

  useEffect(() => {
    if (
      !roundStarted ||
      !timingPref.timed ||
      !current ||
      listOpen ||
      answered ||
      paused ||
      showResults
    ) {
      return;
    }

    const deadline = performance.now() + readRemaining();
    const interval = setInterval(() => {
      const next = Math.max(0, deadline - performance.now());
      setRemainingMs(next);
      if (next === 0) {
        clearInterval(interval);
        onTimeout(current);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    roundStarted,
    timingPref.timed,
    timingPref.seconds,
    current,
    listOpen,
    answered,
    paused,
    showResults,
  ]);

  function startRound() {
    if (!order.length) return;
    roundStartRef.current = Date.now();
    activeSelection.current = selection;
    setRoundStarted(true);
    setPaused(false);
    setRemainingMs(timingPref.seconds * 1000);
  }

  function advance() {
    const next = index + 1;
    if (next >= order.length) {
      setShowResults(true);
      void recordGameCompleted('speedRound', {
        category,
        correctCount,
        totalCount: order.length,
        score: correctCount * POINTS_PER_CORRECT,
        durationSeconds: Math.round(
          (Date.now() - roundStartRef.current) / 1000,
        ),
      });
      return;
    }
    setIndex(next);
    startQuestion(order[next], pool);
  }

  function handlePracticeMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  function handleTimeout(currentWord: WordEntryWithId) {
    if (answeringRef.current) return;
    answeringRef.current = true;
    setAnswered((prev) => prev ?? currentWord);
    setFeedback({
      text: `הזמן נגמר! התשובה הנכונה: "${currentWord.translation}"`,
      color: 'text-red-600',
    });
    recordLocal(0, false);
    void recordAnswer({
      points: 0,
      correct: false,
      currentStreak: 0,
      word: currentWord,
    });
    setMissedWords((m) => [...m, currentWord]);
  }

  function handleAnswer(opt: WordEntryWithId) {
    if (answeringRef.current || paused) return;
    answeringRef.current = true;
    const isCorrect = opt.word === current.word;
    setAnswered(opt);
    recordLocal(POINTS_PER_CORRECT, isCorrect);
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    } else {
      setMissedWords((m) => [...m, current]);
    }
    setFeedback(
      isCorrect
        ? { text: 'נכון! ✓', color: 'text-green-600' }
        : {
            text: `לא נכון. התשובה הנכונה: "${current.translation}"`,
            color: 'text-red-600',
          },
    );
    void recordAnswer({
      points: isCorrect ? POINTS_PER_CORRECT : 0,
      correct: isCorrect,
      currentStreak: isCorrect ? streak + 1 : 0,
      word: current,
    });
  }

  const totalMs = timingPref.seconds * 1000;
  const remainingPct =
    totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;
  const remainingSeconds = Math.ceil(remainingMs / 1000);

  return (
    <main className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink
        backTo={{
          href: '/games',
          label:
            roundStarted && !showResults ? 'יציאה מהתרגול' : 'חזרה למשחקים',
        }}
      />
      <GameHeader
        title={
          <>
            ⏱️ סבב מהיר{' '}
            {category !== 'mixed' && (
              <BandBadge band={getCategoryBand(category)} />
            )}
          </>
        }
        score={score}
        streak={streak}
      />
      <CategorySelect
        categories={CATEGORIES}
        value={category}
        onChange={setCategory}
        unlockedCategories={unlockedCategories}
        onWordListChange={setListOpen}
      />
      <WordFilters value={filter} counts={counts} onChange={setFilter} />

      {loading ? (
        <p className="text-center text-muted-foreground text-sm">
          טוען מילים...
        </p>
      ) : showResults ? (
        <section className="text-center py-10">
          <h2
            ref={resultsRef}
            tabIndex={-1}
            className="text-primary font-bold text-xl mb-2"
          >
            הסבב הושלם! 🎉
          </h2>
          <p className="text-muted-foreground mb-6">
            ענית נכון על {correctCount} מתוך {order.length} שאלות.
          </p>
          {missedWords.length > 0 && (
            <div className="text-start bg-card border rounded-2xl p-4 mb-6 max-w-sm mx-auto">
              <h3 className="font-semibold text-sm mb-2 text-center">
                מילים לתרגול נוסף
              </h3>
              <ul className="space-y-1.5">
                {missedWords.map((w, i) => (
                  <li
                    key={`${w.word}-${i}`}
                    className="flex items-center justify-between text-sm gap-3"
                  >
                    <span dir="ltr" lang="en" className="font-medium">
                      {w.word}
                    </span>
                    <span className="text-muted-foreground">
                      {w.translation}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex gap-2.5 justify-center flex-wrap">
            <Button
              onClick={() => {
                pendingPracticeRef.current = null;
                setRoundKey((k) => k + 1);
              }}
            >
              שחקו שוב
            </Button>
            {missedWords.length > 0 && (
              <Button variant="secondary" onClick={handlePracticeMissed}>
                תרגלו את המילים שטעיתם ({missedWords.length})
              </Button>
            )}
            <Link to="/games">
              <Button variant="outline">לרשימת המשחקים</Button>
            </Link>
          </div>
        </section>
      ) : !order.length ? (
        <EmptyGameState />
      ) : !roundStarted ? (
        <section className="bg-card border rounded-2xl p-5 text-center space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant={!timingPref.timed ? 'default' : 'outline'}
              aria-pressed={!timingPref.timed}
              className="h-11"
              onClick={() => updateTimingPref({ ...timingPref, timed: false })}
            >
              בלי הגבלת זמן
            </Button>
            <Button
              type="button"
              variant={timingPref.timed ? 'default' : 'outline'}
              aria-pressed={timingPref.timed}
              className="h-11"
              onClick={() => updateTimingPref({ ...timingPref, timed: true })}
            >
              עם הגבלת זמן
            </Button>
            {timingPref.timed && (
              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="זמן לשאלה"
              >
                {TIMED_OPTIONS.map((sec) => (
                  <Button
                    key={sec}
                    type="button"
                    size="sm"
                    variant={
                      timingPref.seconds === sec ? 'secondary' : 'outline'
                    }
                    aria-pressed={timingPref.seconds === sec}
                    className="h-11 min-w-12"
                    onClick={() =>
                      updateTimingPref({ timed: true, seconds: sec })
                    }
                  >
                    {sec} שנ&apos;
                  </Button>
                ))}
              </div>
            )}
          </div>
          <Button type="button" className="h-11 px-8" onClick={startRound}>
            מתחילים
          </Button>
        </section>
      ) : current ? (
        <section>
          <div className="mb-3">
            <span className="text-sm text-muted-foreground">
              שאלה {index + 1} מתוך {order.length}
            </span>
            <Progress
              value={(index / order.length) * 100}
              aria-label={`שאלה ${index + 1} מתוך ${order.length}`}
              className="mt-1.5"
            />
          </div>

          {timingPref.timed && (
            <div className="flex items-center gap-3 mb-5">
              <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-[width] duration-100 ease-linear"
                  style={{ width: `${remainingPct}%` }}
                />
              </div>
              <span className="text-sm font-medium tabular-nums min-w-12 text-end">
                {remainingSeconds} שנ&apos;
              </span>
              {!answered && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? 'ממשיכים' : 'עוצרים רגע'}
                </Button>
              )}
            </div>
          )}

          <div className="text-center mb-6">
            <p className="text-muted-foreground mb-1.5">מה המשמעות של המילה?</p>
            <h2
              ref={promptRef}
              tabIndex={-1}
              className="text-3xl text-primary font-bold m-0 outline-none"
              dir="ltr"
              lang="en"
            >
              {current.word}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-1 gap-2.5">
            {options.map((opt) => {
              const isThisCorrect = opt.word === current.word;
              const isAnswered = !!answered;
              return (
                <button
                  key={opt.word}
                  disabled={isAnswered || paused}
                  onClick={() => handleAnswer(opt)}
                  className={cn(
                    'rounded-2xl border-[3px] bg-card px-2 sm:px-4 py-3.5 text-center text-lg [overflow-wrap:anywhere] transition-colors',
                    !isAnswered && !paused && 'hover:bg-accent cursor-pointer',
                    isAnswered &&
                      isThisCorrect &&
                      'bg-green-100 border-green-500 text-green-700 font-semibold',
                    isAnswered &&
                      !isThisCorrect &&
                      answered &&
                      opt.word === answered.word &&
                      'bg-red-100 border-red-500 text-red-700 font-semibold',
                  )}
                >
                  {opt.translation}
                </button>
              );
            })}
          </div>

          <p
            ref={feedbackRef}
            tabIndex={-1}
            aria-live="polite"
            className={cn(
              'min-h-6 text-center font-semibold mt-3.5 outline-none',
              feedback?.color,
            )}
          >
            {feedback?.text}
          </p>

          {answered && (
            <div className="mt-3 text-center">
              <Button type="button" className="h-11 px-8" onClick={advance}>
                ממשיכים
              </Button>
            </div>
          )}
        </section>
      ) : (
        <EmptyGameState />
      )}
    </main>
  );
}
