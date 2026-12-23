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
import { useGameWords, choicePool } from '../../../hooks/use-game-words';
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

const ROUND_SIZE = 10;
const POINTS_PER_CORRECT = 10;
const CATEGORIES = getCategoryKeysForBand(3);

function blankOutWord(example: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'i');
  return re.test(example) ? example.replace(re, '_____') : example;
}

export function FillBlankPage() {
  useDocumentTitle('השלמת משפטים');
  const location = useLocation();
  const { score, streak, recordLocal } = useGameScore('fillBlank');
  const { unlockedBand, loading: placementLoading } = usePlacement();
  const gameLocked = placementLoading || unlockedBand < 3;
  const [loading, setLoading] = useState(true);
  const [pool, setPool] = useState<WordEntryWithId[]>([]);
  const [order, setOrder] = useState<WordEntryWithId[]>([]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedWords, setMissedWords] = useState<WordEntryWithId[]>([]);
  const [options, setOptions] = useState<WordEntryWithId[]>([]);
  const [answered, setAnswered] = useState<WordEntryWithId | null>(null);
  const [showResults, setShowResults] = useState(false);
  const answeringRef = useRef(false);
  const pendingPracticeRef = useRef<{
    category: CategoryKey;
    words: WordEntryWithId[];
  } | null>(null);
  const roundScoreRef = useRef(0);
  const correctCountRef = useRef(0);
  const roundStartRef = useRef(0);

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
  } = useGameWords(CATEGORIES, roundKey, !gameLocked);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!ready) {
      setLoading(true);
      return;
    }
    const usable = words.filter(
      (w) => blankOutWord(w.example, w.word) !== w.example,
    );
    let nextOrder: WordEntryWithId[];
    if (
      pendingPracticeRef.current &&
      pendingPracticeRef.current.category === category
    ) {
      nextOrder = shuffle(pendingPracticeRef.current.words);
    } else {
      nextOrder = shuffle(usable).slice(0, Math.min(ROUND_SIZE, usable.length));
    }
    pendingPracticeRef.current = null;
    const choices = choicePool(usable, allWords, 'word');
    setPool(choices);
    setOrder(nextOrder);
    setIndex(0);
    setCorrectCount(0);
    setMissedWords([]);
    setShowResults(false);
    setAnswered(null);
    answeringRef.current = false;
    correctCountRef.current = 0;
    roundScoreRef.current = 0;
    roundStartRef.current = Date.now();
    setLoading(false);
    if (nextOrder.length) setOptions(buildOptions(nextOrder[0], choices));
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, [category, roundKey, words, ready, allWords]);

  function handlePracticeMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  function buildOptions(current: WordEntryWithId, words: WordEntryWithId[]) {
    const wrong = shuffle(words.filter((w) => w.word !== current.word)).slice(
      0,
      3,
    );
    return shuffle([current, ...wrong]);
  }

  function handleAnswer(opt: WordEntryWithId) {
    if (answeringRef.current) return;
    answeringRef.current = true;
    const current = order[index];
    const isCorrect = opt.word === current.word;
    setAnswered(opt);
    recordLocal(POINTS_PER_CORRECT, isCorrect);
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      correctCountRef.current += 1;
      roundScoreRef.current += POINTS_PER_CORRECT;
    } else {
      setMissedWords((m) => [...m, current]);
    }
    void recordAnswer({
      points: isCorrect ? POINTS_PER_CORRECT : 0,
      correct: isCorrect,
      currentStreak: isCorrect ? streak + 1 : 0,
      wordId: current.id,
    });

    advanceTimer.current = setTimeout(() => {
      const next = index + 1;
      if (next >= order.length) {
        setShowResults(true);
        void recordGameCompleted('fillBlank', {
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
      setAnswered(null);
      answeringRef.current = false;
      setOptions(buildOptions(order[next], pool));
    }, 1200);
  }

  const current = order[index];

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />
      <GameHeader
        title={
          <>
            ✏️ השלמת משפטים <BandBadge band={3} />
          </>
        }
        score={score}
        streak={streak}
      />

      {gameLocked ? (
        <section className="text-center py-10">
          <p className="text-4xl mb-3">🔒</p>
          <h2 className="text-primary font-bold text-xl mb-2">
            משחק זה דורש רמה 3 - מתקדם
          </h2>
          <p className="text-muted-foreground mb-6">
            עברו את מבחן הרמה בהצלחה גבוהה יותר, או תרגלו במשחקים אחרים כדי
            להתקדם לרמה המתקדמת.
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
                ענית נכון על {correctCount} מתוך {order.length} משפטים.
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
                השלימו את המשפט עם המילה הנכונה:
              </p>
              <div
                className="text-center text-lg leading-relaxed bg-card border rounded-2xl py-6 px-4.5 mb-5"
                dir="ltr"
                lang="en"
              >
                {blankOutWord(current.example, current.word)}
              </div>

              <div className="flex flex-col gap-2.5">
                {options.map((opt) => {
                  const isThisCorrect = opt.word === current.word;
                  const isAnswered = !!answered;
                  return (
                    <button
                      key={opt.word}
                      disabled={isAnswered}
                      dir="ltr"
                      lang="en"
                      onClick={() => handleAnswer(opt)}
                      className={cn(
                        'rounded-2xl border-[3px] bg-card px-4 py-3.5 text-center text-lg transition-colors',
                        !isAnswered && 'hover:bg-accent cursor-pointer',
                        isAnswered &&
                          isThisCorrect &&
                          'bg-green-100 border-green-500 text-green-700 font-semibold',
                        isAnswered &&
                          !isThisCorrect &&
                          opt.word === answered?.word &&
                          'bg-red-100 border-red-500 text-red-700 font-semibold',
                      )}
                    >
                      {opt.word}
                    </button>
                  );
                })}
              </div>

              <p
                aria-live="polite"
                className={cn(
                  'min-h-6 text-center font-semibold mt-3.5',
                  answered &&
                    (answered.word === current.word
                      ? 'text-green-600'
                      : 'text-red-600'),
                )}
              >
                {answered
                  ? answered.word === current.word
                    ? 'נכון! ✓'
                    : `לא נכון. המילה הנכונה: "${current.word}"`
                  : ''}
              </p>
            </section>
          ) : (
            <EmptyGameState />
          )}
        </>
      )}
    </div>
  );
}
