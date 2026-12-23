import { BackLink } from '../../../components/top-bar';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { GameHeader } from '../../../components/game-header';
import { CategorySelect } from '../../../components/category-select';
import { BandBadge } from '../../../components/band-badge';
import { useGameScore } from '../../../hooks/use-game-score';
import { usePlacement } from '../../../context/placement-context';
import { WordFilters } from '../../../components/word-filters';
import { useGameWords } from '../../../hooks/use-game-words';
import type { WordEntryWithId } from '../../../lib/words';
import { recordAnswer, recordGameCompleted } from '../../../lib/user-stats';
import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Progress } from '@learn-english/ui/components/ui/progress';
import { cn } from '@learn-english/ui/lib/utils';
import { EmptyGameState } from '../../../components/empty-game-state';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import {
  getCategoryKeysForBand,
  shuffle,
} from '@learn-english/english-contract';
import type { CategoryKey } from '@learn-english/english-contract';

const ROUND_SIZE = 10;
const CATEGORIES = getCategoryKeysForBand(3);
const speechSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window;

function speak(text: string) {
  if (!speechSupported) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.85;
  window.speechSynthesis.speak(utterance);
}

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function ListeningPage() {
  useDocumentTitle('אתגר האזנה');
  const location = useLocation();
  const { score, streak, recordLocal } = useGameScore('listening');
  const { unlockedBand, loading: placementLoading } = usePlacement();
  const gameLocked = placementLoading || unlockedBand < 3;
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<WordEntryWithId[]>([]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [input, setInput] = useState('');
  const [disabled, setDisabled] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    color: string;
  } | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [missedWords, setMissedWords] = useState<WordEntryWithId[]>([]);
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
  const inputRef = useRef<HTMLInputElement>(null);
  const answeringRef = useRef(false);
  const pendingPracticeRef = useRef<{
    category: CategoryKey;
    words: WordEntryWithId[];
  } | null>(null);
  const roundScoreRef = useRef(0);
  const correctCountRef = useRef(0);
  const roundStartRef = useRef(0);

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
      nextOrder = shuffle(words).slice(0, Math.min(ROUND_SIZE, words.length));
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
    if (nextOrder.length) startWord(nextOrder[0]);
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, roundKey, words, ready]);

  function startWord(word: WordEntryWithId) {
    setInput('');
    setDisabled(false);
    answeringRef.current = false;
    setFeedback(null);
    setHintUsed(false);
    setTimeout(() => inputRef.current?.focus(), 0);
    speak(word.word);
  }

  function handlePracticeMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  function advance() {
    const next = index + 1;
    if (next >= order.length) {
      setShowResults(true);
      void recordGameCompleted('listening', {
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
    startWord(order[next]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (answeringRef.current) return;
    const current = order[index];
    if (normalize(input) === normalize(current.word)) {
      const points = hintUsed ? 6 : 12;
      recordLocal(points, true);
      setCorrectCount((c) => c + 1);
      correctCountRef.current += 1;
      roundScoreRef.current += points;
      setFeedback({
        text: `נכון! +${points} נקודות ✓`,
        color: 'text-green-600',
      });
      setDisabled(true);
      answeringRef.current = true;
      void recordAnswer({
        points,
        correct: true,
        currentStreak: streak + 1,
        wordId: current.id,
      });
      advanceTimer.current = setTimeout(advance, 900);
    } else {
      setFeedback({
        text: 'לא בדיוק, נסו שוב! (או האזינו שוב)',
        color: 'text-red-600',
      });
      recordLocal(0, false);
      void recordAnswer({
        points: 0,
        correct: false,
        currentStreak: 0,
        wordId: current.id,
      });
      inputRef.current?.select();
    }
  }

  function handleHint() {
    if (answeringRef.current) return;
    setHintUsed(true);
    setFeedback({
      text: `רמז: ${order[index].translation}`,
      color: 'text-muted-foreground',
    });
  }

  function handleSkip() {
    if (answeringRef.current) return;
    const current = order[index];
    setMissedWords((m) => [...m, current]);
    setFeedback({
      text: `המילה הייתה: ${current.word}`,
      color: 'text-red-600',
    });
    recordLocal(0, false);
    void recordAnswer({
      points: 0,
      correct: false,
      currentStreak: 0,
      wordId: current.id,
    });
    setDisabled(true);
    answeringRef.current = true;
    advanceTimer.current = setTimeout(advance, 1400);
  }

  const current = order[index];

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />
      <GameHeader
        title={
          <>
            🎧 אתגר האזנה <BandBadge band={3} />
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

          {!speechSupported && (
            <p className="text-center text-muted-foreground text-sm mb-3">
              הדפדפן שלכם לא תומך בהקראה קולית (Web Speech API). נסו בדפדפן אחר,
              כמו Chrome או Edge.
            </p>
          )}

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
                שמעתם וכתבתם נכון {correctCount} מתוך {order.length} מילים.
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
                  מילה {index + 1} מתוך {order.length}
                </span>
                <Progress
                  value={(index / order.length) * 100}
                  className="mt-1.5"
                />
              </div>

              <p className="text-center text-muted-foreground mb-2">
                הקשיבו וכתבו את מה ששמעתם:
              </p>
              <Button
                type="button"
                className="block mx-auto mb-5 rounded-full px-8 py-6 text-lg"
                onClick={() => speak(current.word)}
              >
                🔊 השמיעו
              </Button>

              <form onSubmit={handleSubmit} className="flex gap-2.5 mb-3">
                <Input
                  ref={inputRef}
                  dir="ltr"
                  lang="en"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="הקלידו כאן..."
                  value={input}
                  disabled={disabled}
                  onChange={(e) => setInput(e.target.value)}
                  className="h-11"
                />
                <Button type="submit" className="h-11">
                  בדיקה ✓
                </Button>
              </form>

              <p
                aria-live="polite"
                className={cn(
                  'min-h-6 text-center font-semibold mb-3',
                  feedback?.color,
                )}
              >
                {feedback?.text}
              </p>

              <div className="flex gap-2.5">
                <Button
                  variant="outline"
                  className="flex-1 h-11"
                  type="button"
                  onClick={handleHint}
                >
                  💡 רמז (תרגום)
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 h-11"
                  type="button"
                  onClick={handleSkip}
                >
                  דלגו
                </Button>
              </div>
            </section>
          ) : (
            <EmptyGameState />
          )}
        </>
      )}
    </div>
  );
}
