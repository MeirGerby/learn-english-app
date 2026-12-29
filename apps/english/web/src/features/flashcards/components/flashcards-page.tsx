import { useActiveRound, useRoundFocus } from '../../../hooks/use-active-round';
import {
  WordFilters,
  MarkIcon,
  labels,
} from '../../../components/word-filters';
import type { WordFilter } from '../../../hooks/use-word-marks';
import { useGameWords, choicePool } from '../../../hooks/use-game-words';
import { Check, X } from 'lucide-react';
import { BackLink } from '../../../components/top-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { GameHeader } from '../../../components/game-header';
import { CategorySelect } from '../../../components/category-select';
import { BandBadge } from '../../../components/band-badge';
import { EmptyGameState } from '../../../components/empty-game-state';
import { useGameScore } from '../../../hooks/use-game-score';
import { usePlacement } from '../../../context/placement-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import type { WordEntryWithId } from '../../../lib/words';
import { recordAnswer, recordGameCompleted } from '../../../lib/user-stats';
import { Button } from '@learn-english/ui/components/ui/button';
import { Progress } from '@learn-english/ui/components/ui/progress';
import { cn } from '@learn-english/ui/lib/utils';
import {
  getCategoryKeys,
  getCategoryBand,
  getCategoryKeysUpToBand,
  shuffle,
  pickDistractors,
} from '@learn-english/english-contract';

const QUIZ_SESSION_SIZE = 10;
const CATEGORIES = getCategoryKeys();

function buildOptions(
  current: WordEntryWithId,
  pool: WordEntryWithId[],
): WordEntryWithId[] {
  return shuffle([current, ...pickDistractors(pool, current, 3)]);
}

export function FlashcardsPage() {
  useDocumentTitle('כרטיסיות וחידון');
  const { score, streak, recordLocal } = useGameScore('flashcards');
  const { unlockedBand } = usePlacement();
  const unlockedCategories = getCategoryKeysUpToBand(unlockedBand);
  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');

  const {
    category,
    setCategory,
    filter,
    setFilter,
    ready,
    allWords: words,
    visible: cards,
    counts,
    statusOf,
    markWord,
    temporaryOnly,
  } = useGameWords(unlockedCategories);
  const [selectedCard, setSelectedCard] = useState<
    WordEntryWithId | undefined
  >();
  const fcIndex = selectedCard ? Math.max(0, cards.indexOf(selectedCard)) : 0;
  const card = cards[fcIndex];
  const currentMark = card ? statusOf(card) : 'unmarked';
  const [flipped, setFlipped] = useState(false);
  const answeringRef = useRef(false);

  const [quizOrder, setQuizOrder] = useState<WordEntryWithId[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [missedWords, setMissedWords] = useState<WordEntryWithId[]>([]);
  const [quizOptions, setQuizOptions] = useState<WordEntryWithId[]>([]);
  const [answeredOption, setAnsweredOption] = useState<WordEntryWithId | null>(
    null,
  );
  const [showQuizResults, setShowQuizResults] = useState(false);
  const quizAnsweringRef = useRef(false);
  const roundStartRef = useRef(0);

  useEffect(() => {
    setSelectedCard(undefined);
    setFlipped(false);
    answeringRef.current = false;
  }, [category]);

  useEffect(() => {
    answeringRef.current = false;
    setFlipped(false);
  }, [card, currentMark]);

  function moveCard(offset: number) {
    setSelectedCard(cards[(fcIndex + offset + cards.length) % cards.length]);
    setFlipped(false);
  }

  function selectFilter(value: WordFilter) {
    setFilter(value);
    setSelectedCard(undefined);
    setFlipped(false);
    answeringRef.current = false;
  }

  function answerCard(known: boolean) {
    if (!card || answeringRef.current) return;
    answeringRef.current = true;
    markWord(card, known ? 'known' : 'unknown');
    recordLocal(known ? 1 : 0, known);
    void recordAnswer({
      points: known ? 1 : 0,
      correct: known,
      currentStreak: known ? streak + 1 : 0,
      word: card,
    });
    moveCard(1);
  }

  const startQuiz = useCallback(
    (order: WordEntryWithId[]) => {
      setQuizOrder(order);
      setQuizIndex(0);
      setQuizCorrectCount(0);
      setMissedWords([]);
      setShowQuizResults(false);
      setAnsweredOption(null);
      quizAnsweringRef.current = false;
      roundStartRef.current = Date.now();
      setQuizOptions(
        order.length ? buildOptions(order[0], choicePool(cards, words)) : [],
      );
    },
    [cards, words],
  );

  const restartQuiz = useCallback(() => {
    startQuiz(shuffle(cards).slice(0, QUIZ_SESSION_SIZE));
  }, [cards, startQuiz]);

  useEffect(restartQuiz, [restartQuiz]);

  function practiceMissed() {
    startQuiz(shuffle(missedWords));
  }

  function handleQuizAnswer(opt: WordEntryWithId) {
    if (quizAnsweringRef.current) return;
    quizAnsweringRef.current = true;
    if (answeredOption) return;
    const current = quizOrder[quizIndex];
    const isCorrect = opt.word === current.word;
    setAnsweredOption(opt);
    recordLocal(10, isCorrect);
    if (isCorrect) setQuizCorrectCount((c) => c + 1);
    else setMissedWords((m) => [...m, current]);
    void recordAnswer({
      points: isCorrect ? 10 : 0,
      correct: isCorrect,
      currentStreak: isCorrect ? streak + 1 : 0,
      word: current,
    });
  }

  function nextQuizQuestion() {
    const nextIndex = quizIndex + 1;
    if (nextIndex >= quizOrder.length) {
      setShowQuizResults(true);
      void recordGameCompleted('quiz', {
        category,
        correctCount: quizCorrectCount,
        totalCount: quizOrder.length,
        score: quizCorrectCount * 10,
        durationSeconds: Math.round(
          (Date.now() - roundStartRef.current) / 1000,
        ),
      });
      return;
    }
    setQuizIndex(nextIndex);
    setAnsweredOption(null);
    quizAnsweringRef.current = false;
    setQuizOptions(
      buildOptions(quizOrder[nextIndex], choicePool(cards, words)),
    );
  }

  const currentQuizWord = quizOrder[quizIndex];

  useActiveRound(
    ready &&
      (mode === 'flashcards' ? !!card : !showQuizResults && !!currentQuizWord),
  );
  const resultsRef = useRoundFocus<HTMLHeadingElement>(
    mode === 'quiz' && showQuizResults,
    mode === 'quiz' && showQuizResults,
  );
  const questionRef = useRoundFocus<HTMLDivElement>(
    currentQuizWord,
    mode === 'quiz' && !showQuizResults,
  );
  const feedbackRef = useRoundFocus<HTMLParagraphElement>(
    answeredOption,
    !!answeredOption,
  );
  const cardRef = useRoundFocus<HTMLDivElement>(card, mode === 'flashcards');
  return (
    <main className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />

      <GameHeader
        title={
          <>
            🗂️ כרטיסיות וחידון{' '}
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
      />

      {!ready ? (
        <p className="text-center text-muted-foreground text-sm">
          טוען מילים...
        </p>
      ) : (
        <>
          <div className="flex gap-2 mb-3">
            <Button
              className="flex-1 h-11"
              variant={mode === 'flashcards' ? 'default' : 'secondary'}
              onClick={() => setMode('flashcards')}
            >
              כרטיסיות
            </Button>
            <Button
              className="flex-1 h-11"
              variant={mode === 'quiz' ? 'default' : 'secondary'}
              onClick={() => setMode('quiz')}
            >
              חידון
            </Button>
          </div>

          <WordFilters value={filter} counts={counts} onChange={selectFilter} />
          {temporaryOnly && (
            <p role="status" className="mb-2 text-sm">
              הסימונים נשמרים רק בלשונית זו.
            </p>
          )}
          {mode === 'flashcards' &&
            (card ? (
              <section>
                <div className="relative [perspective:1200px] mb-3">
                  <span
                    className="word-state absolute start-3 top-3 z-10 pointer-events-none"
                    data-mark={currentMark}
                    role="img"
                    aria-label={labels[currentMark]}
                  >
                    <MarkIcon mark={currentMark} />
                  </span>
                  <div
                    ref={cardRef}
                    role="button"
                    tabIndex={0}
                    aria-pressed={flipped}
                    aria-labelledby={flipped ? 'card-back' : 'card-front'}

                    className={cn(
                      'relative h-48 sm:h-56 rounded-2xl cursor-pointer transition-transform duration-500 shadow-lg [transform-style:preserve-3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      flipped && '[transform:rotateY(180deg)]',
                    )}
                    onClick={() => setFlipped((f) => !f)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        if (event.key === ' ') {
                          event.preventDefault();
                        }
                        setFlipped((f) => !f);
                      }
                    }}
                  >
                    <div
                      id="card-front"
                      aria-hidden={flipped}
                      style={{ visibility: flipped ? 'hidden' : 'visible' }}
                      className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-6 text-center [backface-visibility:hidden] bg-[var(--forest)] text-white"
                    >
                      <span
                        className="text-2xl sm:text-3xl font-bold wrap-anywhere"
                        dir="ltr"
                        lang="en"
                      >
                        {card.word}
                      </span>
                    </div>
                    <div
                      id="card-back"
                      aria-hidden={!flipped}
                      style={{ visibility: flipped ? 'visible' : 'hidden' }}
                      className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center gap-2 px-5 pt-9 pb-4 text-center [backface-visibility:hidden] [transform:rotateY(180deg)] bg-card border"
                    >
                      <span className="text-xl font-semibold">
                        {card.translation}
                      </span>
                      <span
                        className="text-sm text-muted-foreground italic"
                        dir="ltr"
                        lang="en"
                      >
                        {card.example}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-center text-muted-foreground text-sm mb-4">
                  לחצו על הכרטיס כדי להפוך אותו
                </p>
                <div className="flex gap-2 mb-4">
                  <Button
                    className="min-w-0 flex-1 h-11 px-2 gap-1 bg-red-700 text-white hover:bg-red-800"
                    disabled={cards.length === 1 && currentMark === 'unknown'}
                    onClick={() => answerCard(false)}
                  >
                    <X aria-hidden="true" /> עדיין לומד/ת
                  </Button>
                  <Button
                    className="min-w-0 flex-1 h-11 px-2 gap-1 bg-green-800 text-white hover:bg-green-900"
                    disabled={cards.length === 1 && currentMark === 'known'}
                    onClick={() => answerCard(true)}
                  >
                    <Check aria-hidden="true" /> אני כבר יודע/ת
                  </Button>
                </div>
                <div className="flex items-center justify-between mb-4">
                  <Button
                    className="h-11"
                    variant="outline"
                    disabled={cards.length === 1}
                    onClick={() => moveCard(-1)}
                  >
                    הקודם
                  </Button>
                  <span className="text-muted-foreground text-sm">
                    {fcIndex + 1} מתוך {cards.length}
                  </span>
                  <Button
                    className="h-11"
                    variant="outline"
                    disabled={cards.length === 1}
                    onClick={() => moveCard(1)}
                  >
                    הבא
                  </Button>
                </div>
                <Progress
                  aria-label={`כרטיס ${fcIndex + 1} מתוך ${cards.length}`}
                  value={((fcIndex + 1) / cards.length) * 100}
                  className="mt-1.5 mb-4"
                />
              </section>
            ) : words.length ? (
              <section
                className="flight-card p-6 text-center"
                aria-live="polite"
              >
                <p className="mb-3">אין כרטיסיות בסינון הזה.</p>
                <Button variant="outline" onClick={() => selectFilter('all')}>
                  הצגת כל הכרטיסיות
                </Button>
              </section>
            ) : (
              <EmptyGameState />
            ))}

          {mode === 'quiz' &&
            !showQuizResults &&
            (currentQuizWord ? (
              <section>
                <div className="mb-5">
                  <span className="text-sm text-muted-foreground">
                    שאלה {quizIndex + 1} מתוך {quizOrder.length}
                  </span>
                  <Progress
                    ref={questionRef}
                    tabIndex={-1}
                    aria-label={`שאלה ${quizIndex + 1} מתוך ${quizOrder.length}`}
                    value={(quizIndex / quizOrder.length) * 100}
                    className="mt-1.5"
                  />
                </div>
                <div className="text-center mb-6">
                  <p className="text-muted-foreground mb-1.5">
                    מה המשמעות של המילה?
                  </p>
                  <h2
                    className="text-3xl text-primary font-bold m-0"
                    dir="ltr"
                    lang="en"
                  >
                    {currentQuizWord.word}
                  </h2>
                </div>
                <div className="flex flex-col gap-2.5">
                  {quizOptions.map((opt) => {
                    const isThisCorrect = opt.word === currentQuizWord.word;
                    const isAnswered = !!answeredOption;
                    return (
                      <button
                        key={opt.word}
                        disabled={isAnswered}
                        onClick={() => handleQuizAnswer(opt)}
                        className={cn(
                          'rounded-2xl border-[3px] bg-card px-4 py-3.5 text-center text-lg transition-colors',
                          !isAnswered && 'hover:bg-accent cursor-pointer',
                          isAnswered &&
                            isThisCorrect &&
                            'bg-green-500 border-green-500 text-white font-semibold',
                          isAnswered &&
                            !isThisCorrect &&
                            opt.word === answeredOption?.word &&
                            'bg-red-500 border-red-500 text-white font-semibold',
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
                    'text-center mt-3.5 font-semibold min-h-6',
                    answeredOption &&
                      (answeredOption.word === currentQuizWord.word
                        ? 'text-green-500'
                        : 'text-red-500'),
                  )}
                >
                  {answeredOption
                    ? answeredOption.word === currentQuizWord.word
                      ? 'נכון! ✓'
                      : `לא נכון. התשובה הנכונה הייתה: "${currentQuizWord.translation}"`
                    : ''}
                </p>
                {answeredOption && (
                  <Button
                    className="block mx-auto mt-5 h-11"
                    onClick={nextQuizQuestion}
                  >
                    לשאלה הבאה
                  </Button>
                )}
              </section>
            ) : (
              <EmptyGameState />
            ))}

          {mode === 'quiz' && showQuizResults && (
            <section className="text-center py-10">
              <h2
                ref={resultsRef}
                tabIndex={-1}
                className="text-primary font-bold text-xl mb-2"
              >
                סיימתם את החידון! 🎉
              </h2>
              <p className="text-muted-foreground mb-6">
                ענית נכון על {quizCorrectCount} מתוך {quizOrder.length} שאלות.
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
                <Button onClick={restartQuiz}>נסו שוב</Button>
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
          )}
        </>
      )}
    </main>
  );
}
