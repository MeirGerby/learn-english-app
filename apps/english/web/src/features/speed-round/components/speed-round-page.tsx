import { BackLink } from '../../../components/top-bar';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { GameHeader } from '../../../components/game-header';
import { CategorySelect } from '../../../components/category-select';
import { EmptyGameState } from '../../../components/empty-game-state';
import { BandBadge } from '../../../components/band-badge';
import { useGameScore } from '../../../hooks/use-game-score';
import { usePlacement } from '../../../context/placement-context';
import { loadWords, type WordEntryWithId } from '../../../lib/words';
import { recordAnswer, recordGameCompleted } from '../../../lib/user-stats';
import { Button } from '@learn-english/ui/components/ui/button';
import { Progress } from '@learn-english/ui/components/ui/progress';
import { cn } from '@learn-english/ui/lib/utils';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import {
  getCategoryKeys,
  getCategoryBand,
  getCategoryKeysUpToBand,
  shuffle,
  pickDistractors,
} from '@learn-english/english-contract';
import type { CategoryKey } from '@learn-english/english-contract';

const ROUND_SIZE = 12;
const TIME_PER_QUESTION_MS = 6000;
const POINTS_PER_CORRECT = 15;
// Speed Round spans every band's categories, not just one tier - per
// earlier user request for more variety as a fast-recall drill. Now that
// band-gating exists, "every category" means every category the user has
// unlocked; individual categories still lock per their band like
// everywhere else (see CATEGORIES + unlockedCategories below).
const CATEGORIES = getCategoryKeys();

export function SpeedRoundPage() {
  useDocumentTitle('סבב מהיר');
  const { score, streak, recordLocal } = useGameScore('speedRound');
  const { unlockedBand } = usePlacement();
  const unlockedCategories = getCategoryKeysUpToBand(unlockedBand);
  const [category, setCategory] = useState<CategoryKey>(CATEGORIES[0]);
  const [loading, setLoading] = useState(true);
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
  const [timerKey, setTimerKey] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerFillRef = useRef<HTMLDivElement>(null);
  // Always points at the latest advance() closure. startQuestion() is
  // called synchronously from the data-loading effect's .then(), before
  // that render has committed - so the handleTimeout/advance it schedules
  // via setTimeout would otherwise close over stale index/order/pool
  // (still the initial empty state), ending the round after just one
  // unanswered question. Routing every advance() call through this ref
  // instead guarantees the freshest render's version always runs.
  const advanceRef = useRef<() => void>(() => {});
  // Guards handleAnswer against a same-tick double-dispatch (e.g. a
  // bouncing mobile touch firing two click events in the same JS
  // macrotask, before a useState-based guard's setter would have any
  // chance to commit a re-render). A ref read is live/mutable rather than
  // closure-captured, so it correctly blocks the second same-tick call -
  // see CLAUDE.md rule 73 for the same fix already proven in
  // FlashcardsPage.tsx. Reset only from startQuestion(), which is only
  // ever reached asynchronously (a .then() callback or a deferred
  // setTimeout via advance()), never synchronously within handleAnswer's
  // own call stack.
  const answeringRef = useRef(false);
  // Set by handlePracticeMissed() to seed the next round with exactly the
  // words the student got wrong (skipping the random ROUND_SIZE sample
  // below), tagged with the category it was requested for and consumed
  // (cleared) the instant the data-loading effect below observes it -
  // whether or not it matched - so a stale tag can never leak into a later,
  // unrelated round. See CLAUDE.md rule 100 for the same fix already
  // proven in FillBlankPage.tsx.
  const pendingPracticeRef = useRef<{
    category: CategoryKey;
    words: WordEntryWithId[];
  } | null>(null);
  // Tracks when the current round started, purely for the recordGameCompleted
  // session summary's durationSeconds - reset alongside the other per-round
  // state below, whether that's a fresh random round or a practice-missed
  // restart (both funnel through the same effect).
  const roundStartRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadWords(category).then((words) => {
      if (cancelled) return;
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
      // pool is always the full loaded category list (not the practice
      // subset) - buildOptions()/pickDistractors() draws multiple-choice
      // distractors from it, and a 1-3-word practice set couldn't supply
      // 3 distinct wrong options on its own.
      setPool(words);
      setOrder(nextOrder);
      setIndex(0);
      setCorrectCount(0);
      setMissedWords([]);
      setShowResults(false);
      setLoading(false);
      roundStartRef.current = Date.now();
      if (nextOrder.length) startQuestion(nextOrder[0], words);
    });
    return () => {
      cancelled = true;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, roundKey]);

  function buildOptions(current: WordEntryWithId, words: WordEntryWithId[]) {
    const wrong = pickDistractors(words, current, 3);
    return shuffle([current, ...wrong]);
  }

  function startQuestion(word: WordEntryWithId, words: WordEntryWithId[]) {
    answeringRef.current = false;
    setAnswered(null);
    setFeedback(null);
    setOptions(buildOptions(word, words));
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setTimerKey((k) => k + 1);
    timeoutRef.current = setTimeout(
      () => handleTimeout(word),
      TIME_PER_QUESTION_MS,
    );
  }

  useEffect(() => {
    const el = timerFillRef.current;
    if (!el) return;
    el.style.transition = 'none';
    el.style.width = '100%';
    void el.offsetWidth;
    el.style.transition = `width ${TIME_PER_QUESTION_MS}ms linear`;
    el.style.width = '0%';
  }, [timerKey]);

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

  useEffect(() => {
    advanceRef.current = advance;
  });

  function handlePracticeMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  function handleTimeout(current: WordEntryWithId) {
    if (answeringRef.current) return;
    answeringRef.current = true;
    setAnswered((prev) => prev ?? current); // marks answered without a chosen option
    setFeedback({
      text: `הזמן נגמר! התשובה הנכונה: "${current.translation}"`,
      color: 'text-red-600',
    });
    recordLocal(0, false);
    void recordAnswer({
      points: 0,
      correct: false,
      currentStreak: 0,
      wordId: current.id,
    });
    setMissedWords((m) => [...m, current]);
    setTimeout(() => advanceRef.current(), 1200);
  }

  function handleAnswer(opt: WordEntryWithId) {
    if (answeringRef.current) return;
    answeringRef.current = true;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const current = order[index];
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
      wordId: current.id,
    });
    setTimeout(() => advanceRef.current(), 900);
  }

  const current = order[index];

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />
      <GameHeader
        title={
          <>
            ⏱️ סבב מהיר <BandBadge band={getCategoryBand(category)} />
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
      />

      {loading ? (
        <p className="text-center text-muted-foreground text-sm">
          טוען מילים...
        </p>
      ) : showResults ? (
        <section className="text-center py-10">
          <h2 className="text-primary font-bold text-xl mb-2">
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
      ) : current ? (
        <section>
          <div className="mb-3">
            <span className="text-sm text-muted-foreground">
              שאלה {index + 1} מתוך {order.length}
            </span>
            <Progress value={(index / order.length) * 100} className="mt-1.5" />
          </div>

          <div className="h-1.5 bg-muted rounded-full mb-5 overflow-hidden">
            <div ref={timerFillRef} className="h-full bg-primary w-full" />
          </div>

          <div className="text-center mb-6">
            <p className="text-muted-foreground mb-1.5">מה המשמעות של המילה?</p>
            <h2
              className="text-3xl text-primary font-bold m-0"
              dir="ltr"
              lang="en"
            >
              {current.word}
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {options.map((opt) => {
              const isThisCorrect = opt.word === current.word;
              const isAnswered = !!answered;
              return (
                <button
                  key={opt.word}
                  disabled={isAnswered}
                  onClick={() => handleAnswer(opt)}
                  className={cn(
                    'rounded-2xl border-[3px] bg-card px-4 py-3.5 text-center text-lg transition-colors',
                    !isAnswered && 'hover:bg-accent cursor-pointer',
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
            aria-live="polite"
            className={cn(
              'min-h-6 text-center font-semibold mt-3.5',
              feedback?.color,
            )}
          >
            {feedback?.text}
          </p>
        </section>
      ) : (
        <EmptyGameState />
      )}
    </div>
  );
}
