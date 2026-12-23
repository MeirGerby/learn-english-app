import { BackLink } from '../../../components/top-bar';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { GameHeader } from '../../../components/game-header';
import { CategorySelect } from '../../../components/category-select';
import { BandBadge } from '../../../components/band-badge';
import { EmptyGameState } from '../../../components/empty-game-state';
import { useGameScore } from '../../../hooks/use-game-score';
import { usePlacement } from '../../../context/placement-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { WordFilters } from '../../../components/word-filters';
import { useGameWords } from '../../../hooks/use-game-words';
import type { WordEntryWithId } from '../../../lib/words';
import { recordAnswer, recordGameCompleted } from '../../../lib/user-stats';
import { Button } from '@learn-english/ui/components/ui/button';
import { Progress } from '@learn-english/ui/components/ui/progress';
import { cn } from '@learn-english/ui/lib/utils';
import {
  getCategoryKeysForBand,
  shuffle,
} from '@learn-english/english-contract';
import type { CategoryKey } from '@learn-english/english-contract';

const ROUND_SIZE = 8;
const POINTS_PER_CORRECT = 15;
const MIN_TOKENS = 4;
const MAX_TOKENS = 14;
const CATEGORIES = getCategoryKeysForBand(2);

export function SentenceBuilderPage() {
  useDocumentTitle('בניית משפטים');
  const location = useLocation();
  const { score, streak, recordLocal } = useGameScore('sentenceBuilder');
  const { unlockedBand, loading: placementLoading } = usePlacement();
  const gameLocked = placementLoading || unlockedBand < 2;
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<WordEntryWithId[]>([]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [tokens, setTokens] = useState<string[]>([]);
  const [bankIds, setBankIds] = useState<number[]>([]);
  const [answerIds, setAnswerIds] = useState<number[]>([]);
  const [result, setResult] = useState<'correct' | 'incorrect' | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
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
  } = useGameWords(CATEGORIES, roundKey, !gameLocked);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [missedWords, setMissedWords] = useState<WordEntryWithId[]>([]);
  const busyRef = useRef(false);
  const pendingPracticeRef = useRef<{
    category: CategoryKey;
    words: WordEntryWithId[];
  } | null>(null);
  const roundScoreRef = useRef(0);
  const correctCountRef = useRef(0);
  const roundStartRef = useRef(0);

  useEffect(() => {
    busyRef.current = false;
  }, [answerIds, bankIds]);

  useEffect(() => {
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
      const usable = words.filter((w) => {
        const n = w.example.split(' ').length;
        return n >= MIN_TOKENS && n <= MAX_TOKENS;
      });
      const pool = usable.length >= ROUND_SIZE ? usable : words;
      nextOrder = shuffle(pool).slice(0, Math.min(ROUND_SIZE, pool.length));
    }
    pendingPracticeRef.current = null;
    setOrder(nextOrder);
    setIndex(0);
    setCorrectCount(0);
    setShowResults(false);
    setMissedWords([]);
    correctCountRef.current = 0;
    roundScoreRef.current = 0;
    roundStartRef.current = Date.now();
    setLoading(false);
    if (nextOrder.length) startSentence(nextOrder[0]);
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, roundKey, words, ready]);

  function practiceMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  function startSentence(word: WordEntryWithId) {
    const nextTokens = word.example.split(' ');
    setTokens(nextTokens);
    setBankIds(shuffle(nextTokens.map((_, i) => i)));
    setAnswerIds([]);
    setResult(null);
    setHintsUsed(0);
  }

  function advance() {
    const next = index + 1;
    if (next >= order.length) {
      setShowResults(true);
      void recordGameCompleted('sentenceBuilder', {
        category,
        correctCount: correctCountRef.current,
        totalCount: order.length,
        score: roundScoreRef.current,
        durationSeconds: Math.round(
          (Date.now() - roundStartRef.current) / 1000,
        ),
      });
      return;
    }
    setIndex(next);
    startSentence(order[next]);
  }

  function placeChip(id: number) {
    if (result) return;
    if (busyRef.current) return;
    busyRef.current = true;
    setBankIds((ids) => ids.filter((x) => x !== id));
    setAnswerIds((ids) => {
      const next = [...ids, id];
      if (next.length === tokens.length) {
        const isCorrect = next.every((chipId, i) => chipId === i);
        setResult(isCorrect ? 'correct' : 'incorrect');
        recordLocal(
          isCorrect ? Math.max(POINTS_PER_CORRECT - hintsUsed * 3, 2) : 0,
          isCorrect,
        );
        if (isCorrect) {
          setCorrectCount((c) => c + 1);
          correctCountRef.current += 1;
          roundScoreRef.current += Math.max(
            POINTS_PER_CORRECT - hintsUsed * 3,
            2,
          );
        } else setMissedWords((m) => [...m, current]);
        void recordAnswer({
          points: isCorrect
            ? Math.max(POINTS_PER_CORRECT - hintsUsed * 3, 2)
            : 0,
          correct: isCorrect,
          currentStreak: isCorrect ? streak + 1 : 0,
          wordId: current.id,
        });
        advanceTimer.current = setTimeout(advance, isCorrect ? 900 : 2200);
      }
      return next;
    });
  }

  function returnChip(id: number) {
    if (result) return;
    if (busyRef.current) return;
    busyRef.current = true;
    setAnswerIds((ids) => ids.filter((x) => x !== id));
    setBankIds((ids) => [...ids, id]);
  }

  function resetAttempt() {
    if (result) return;
    if (busyRef.current) return;
    busyRef.current = true;
    setBankIds(shuffle(tokens.map((_, i) => i)));
    setAnswerIds([]);
  }

  function handleHint() {
    if (result || busyRef.current) return;
    const nextId = bankIds.find((id) => id === answerIds.length);
    if (nextId === undefined) return;
    setHintsUsed((h) => h + 1);
    placeChip(nextId);
  }

  function handleSkip() {
    if (result || busyRef.current) return;
    busyRef.current = true;
    setResult('incorrect');
    recordLocal(0, false);
    void recordAnswer({
      points: 0,
      correct: false,
      currentStreak: 0,
      wordId: current.id,
    });
    setMissedWords((m) => [...m, current]);
    advanceTimer.current = setTimeout(advance, 2200);
  }

  const current = order[index];

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />
      <GameHeader
        title={
          <>
            🧱 בניית משפטים <BandBadge band={2} />
          </>
        }
        score={score}
        streak={streak}
      />

      {gameLocked ? (
        <section className="text-center py-10">
          <p className="text-4xl mb-3">🔒</p>
          <h2 className="text-primary font-bold text-xl mb-2">
            משחק זה דורש רמה 2 - בינוני
          </h2>
          <p className="text-muted-foreground mb-6">
            עברו את מבחן הרמה בהצלחה גבוהה יותר, או תרגלו במשחקים אחרים כדי
            להתקדם לרמה הבינונית.
          </p>
          <div className="flex gap-2.5 justify-center">
            <Link to="/placement-test" search={{ redirect: location.pathname }}>
              <Button className="h-11">מבחן רמה</Button>
            </Link>
            <Link to="/games">
              <Button variant="outline" className="h-11">
                חזרה למשחקים
              </Button>
            </Link>
          </div>
        </section>
      ) : (
        <>
          <CategorySelect
            categories={CATEGORIES}
            value={category}
            onChange={setCategory}
          />
          <WordFilters value={filter} counts={counts} onChange={setFilter} />

          {loading ? (
            <p className="text-center text-muted-foreground text-sm">
              טוען מילים...
            </p>
          ) : showResults ? (
            <section className="text-center py-10">
              <h2 className="text-primary font-bold text-xl mb-2">
                הסיבוב הושלם! 🎉
              </h2>
              <p className="text-muted-foreground mb-6">
                בניתם נכון {correctCount} מתוך {order.length} משפטים.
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
                  <Button variant="secondary" onClick={practiceMissed}>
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
              <div className="mb-5">
                <span className="text-sm text-muted-foreground">
                  משפט {index + 1} מתוך {order.length}
                </span>
                <Progress
                  value={(index / order.length) * 100}
                  className="mt-1.5"
                />
              </div>

              <p className="text-center text-muted-foreground mb-2">
                סדרו את המילים כדי לבנות משפט עם המילה{' '}
                <span
                  dir="ltr"
                  lang="en"
                  className="font-semibold text-primary"
                >
                  {current.word}
                </span>
                :
              </p>

              <div
                dir="ltr"
                lang="en"
                className={cn(
                  'min-h-16 flex flex-wrap gap-2 items-start content-start rounded-2xl border-2 border-dashed p-3 mb-3',
                  result === 'correct' && 'border-green-500 bg-green-50',
                  result === 'incorrect' && 'border-red-500 bg-red-50',
                  !result && 'border-border bg-card',
                )}
              >
                {answerIds.length === 0 && (
                  <span className="text-muted-foreground text-sm">
                    לחצו על המילים למטה כדי להוסיף אותן כאן
                  </span>
                )}
                {answerIds.map((id) => (
                  <button
                    key={id}
                    dir="ltr"
                    lang="en"
                    disabled={!!result}
                    onClick={() => returnChip(id)}
                    className="rounded-lg border bg-primary/10 border-primary px-3.5 py-2.5 text-sm min-h-11"
                  >
                    {tokens[id]}
                  </button>
                ))}
              </div>

              <div
                dir="ltr"
                lang="en"
                className="flex flex-wrap gap-2 mb-3 min-h-11"
              >
                {bankIds.map((id) => (
                  <button
                    key={id}
                    dir="ltr"
                    lang="en"
                    onClick={() => placeChip(id)}
                    className="rounded-lg border px-3.5 py-2.5 text-sm min-h-11 hover:bg-accent cursor-pointer"
                  >
                    {tokens[id]}
                  </button>
                ))}
              </div>

              <p
                aria-live="polite"
                className={cn(
                  'text-center font-semibold mb-3 min-h-[28px]',
                  result === 'correct' && 'text-green-600',
                  result === 'incorrect' && 'text-red-600',
                )}
              >
                {result === 'correct' ? (
                  'נכון! ✓'
                ) : result === 'incorrect' ? (
                  <>
                    המשפט הנכון:{' '}
                    <span dir="ltr" lang="en">
                      {tokens.join(' ')}
                    </span>
                  </>
                ) : (
                  ''
                )}
              </p>

              {!result && (
                <div className="flex gap-2.5">
                  {bankIds.length > 0 && answerIds.length > 0 && (
                    <Button
                      variant="outline"
                      className="flex-1 h-11"
                      type="button"
                      onClick={resetAttempt}
                    >
                      נקו והתחילו מחדש
                    </Button>
                  )}
                  {bankIds.length > 1 && bankIds.includes(answerIds.length) && (
                    <Button
                      variant="outline"
                      className="flex-1 h-11"
                      type="button"
                      onClick={handleHint}
                    >
                      💡 רמז
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="flex-1 h-11"
                    type="button"
                    onClick={handleSkip}
                  >
                    דלגו
                  </Button>
                </div>
              )}
            </section>
          ) : (
            <EmptyGameState />
          )}
        </>
      )}
    </div>
  );
}
