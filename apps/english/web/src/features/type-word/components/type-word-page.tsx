import { BackLink } from '../../../components/top-bar';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { GameHeader } from '../../../components/game-header';
import { CategorySelect } from '../../../components/category-select';
import { BandBadge } from '../../../components/band-badge';
import { EmptyGameState } from '../../../components/empty-game-state';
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
import { useDocumentTitle } from '../../../hooks/use-document-title';
import {
  getCategoryKeysForBand,
  shuffle,
} from '@learn-english/english-contract';
import type { CategoryKey } from '@learn-english/english-contract';

const ROUND_SIZE = 10;
const CATEGORIES = getCategoryKeysForBand(2);

function blankOutWord(example: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'i');
  return re.test(example) ? example.replace(re, '_____') : example;
}

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function TypeWordPage() {
  useDocumentTitle('כתבו את המילה');
  const location = useLocation();
  const { score, streak, recordLocal } = useGameScore('typeWord');
  const { unlockedBand, loading: placementLoading } = usePlacement();
  const gameLocked = placementLoading || unlockedBand < 2;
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
  const [hint, setHint] = useState<string | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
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
    if (pendingPracticeRef.current?.category === category) {
      nextOrder = shuffle(pendingPracticeRef.current.words);
    } else {
      const usable = words.filter(
        (w) => blankOutWord(w.example, w.word) !== w.example,
      );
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
    if (nextOrder.length) startWord();
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, roundKey, words, ready]);

  function startWord() {
    setInput('');
    setDisabled(false);
    answeringRef.current = false;
    setFeedback(null);
    setHint(null);
    setHintsUsed(0);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function advance() {
    const next = index + 1;
    if (next >= order.length) {
      setShowResults(true);
      void recordGameCompleted('typeWord', {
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
    startWord();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (answeringRef.current) return;
    const current = order[index];
    if (normalize(input) === normalize(current.word)) {
      const points = Math.max(10 - hintsUsed * 3, 2);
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
      setFeedback({ text: 'לא בדיוק, נסו שוב!', color: 'text-red-600' });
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
    const word = order[index].word;
    setHintsUsed((h) => h + 1);
    const revealCount = Math.min(hintsUsed + 1, word.length - 1 || 1);
    const revealed = word.slice(0, revealCount);
    setHint(
      `רמז: ${revealed}${'_'.repeat(Math.max(word.length - revealCount, 0))} (${word.length} אותיות)`,
    );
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

  function practiceMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  const current = order[index];

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />
      <GameHeader
        title={
          <>
            ⌨️ כתבו את המילה <BandBadge band={2} />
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
                כתבתם נכון {correctCount} מתוך {order.length} מילים.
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
                  מילה {index + 1} מתוך {order.length}
                </span>
                <Progress
                  value={(index / order.length) * 100}
                  className="mt-1.5"
                />
              </div>

              <p className="text-center text-muted-foreground mb-2">
                איזו מילה מתאימה לתרגום?
              </p>
              <div className="text-center text-2xl font-bold text-primary bg-card border rounded-2xl py-5 px-4 mb-3">
                {current.translation}
              </div>
              <p
                className="text-center text-muted-foreground text-sm italic mb-3"
                dir="ltr"
                lang="en"
              >
                {blankOutWord(current.example, current.word)}
              </p>

              <p
                aria-live="polite"
                className={cn(
                  'min-h-5 text-center italic text-muted-foreground text-sm mb-3 transition-opacity',
                  hint ? 'opacity-100' : 'opacity-0',
                )}
              >
                {hint}
              </p>

              <form onSubmit={handleSubmit} className="flex gap-2.5 mb-3">
                <Input
                  ref={inputRef}
                  dir="ltr"
                  lang="en"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="הקלידו את המילה באנגלית..."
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
                  💡 רמז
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
