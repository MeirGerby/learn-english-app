import { useActiveRound, useRoundFocus } from '../../../hooks/use-active-round';
import { BackLink } from '../../../components/top-bar';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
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
import { Input } from '@learn-english/ui/components/ui/input';
import { Progress } from '@learn-english/ui/components/ui/progress';
import { cn } from '@learn-english/ui/lib/utils';
import {
  getCategoryKeys,
  getCategoryBand,
  getCategoryKeysUpToBand,
  shuffle,
} from '@learn-english/english-contract';
import type { GameCategory } from '../../../lib/words';

const SESSION_SIZE = 10;
const CATEGORIES = getCategoryKeys();

function scrambleWord(word: string): string {
  const upper = word.toUpperCase();
  return upper
    .split(/([\s/])/)
    .map((token) => {
      if (token === ' ' || token === '/') return token;
      const letters = token.split('');
      if (letters.length <= 1) return token;
      let scrambled: string;
      do {
        scrambled = shuffle(letters).join('');
      } while (scrambled === token);
      return scrambled;
    })
    .join('');
}

export function ScramblePage() {
  useDocumentTitle('ערבוב מילים');
  const { score, streak, recordLocal } = useGameScore('scramble');
  const { unlockedBand } = usePlacement();
  const unlockedCategories = getCategoryKeysUpToBand(unlockedBand);
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<WordEntryWithId[]>([]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [scrambled, setScrambled] = useState('');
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
  } = useGameWords(unlockedCategories, roundKey);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answeringRef = useRef(false);
  const pendingPracticeRef = useRef<{
    category: GameCategory;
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
      nextOrder = shuffle(words).slice(0, Math.min(SESSION_SIZE, words.length));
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, roundKey, words, ready]);

  function startWord(word: WordEntryWithId) {
    setScrambled(scrambleWord(word.word));
    setInput('');
    setDisabled(false);
    answeringRef.current = false;
    setFeedback(null);
    setHint(null);
    setHintsUsed(0);
  }

  function advance() {
    const next = index + 1;
    if (next >= order.length) {
      setShowResults(true);
      void recordGameCompleted('scramble', {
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
    if (input.trim().toLowerCase() === current.word.toLowerCase()) {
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
        word: current,
      });
      advanceTimer.current = setTimeout(advance, 900);
    } else {
      setFeedback({ text: 'לא בדיוק, נסו שוב!', color: 'text-red-600' });
      recordLocal(0, false);
      void recordAnswer({
        points: 0,
        correct: false,
        currentStreak: 0,
        word: current,
      });
      inputRef.current?.select();
    }
  }

  function handlePracticeMissed() {
    pendingPracticeRef.current = { category, words: missedWords };
    setRoundKey((k) => k + 1);
  }

  function handleHint() {
    if (answeringRef.current) return;
    setHintsUsed((h) => h + 1);
    setHint(`רמז: ${order[index].translation}`);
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
      word: current,
    });
    setDisabled(true);
    answeringRef.current = true;
    advanceTimer.current = setTimeout(advance, 1200);
  }

  useActiveRound(!loading && !showResults && !!order[index]);
  const resultsRef = useRoundFocus<HTMLHeadingElement>(
    showResults,
    showResults,
  );
  const inputRef = useRoundFocus<HTMLInputElement>(
    order[index],
    !loading && !showResults && !disabled,
  );
  const feedbackRef = useRoundFocus<HTMLParagraphElement>(
    feedback,
    disabled && !!feedback,
  );
  return (
    <main className="app mx-auto max-w-xl w-full px-4 py-6">
      <BackLink backTo={{ href: '/games', label: 'חזרה למשחקים' }} />
      <GameHeader
        title={
          <>
            🔤 ערבוב מילים{' '}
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
            הסיבוב הושלם! 🎉
          </h2>
          <p className="text-muted-foreground mb-6">
            פתרתם נכון {correctCount} מתוך {order.length} מילים.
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
      ) : order.length > 0 ? (
        <section>
          <div className="mb-5">
            <span className="text-sm text-muted-foreground">
              מילה {index + 1} מתוך {order.length}
            </span>
            <Progress
              aria-label={`שאלה ${index + 1} מתוך ${order.length}`}
              value={(index / order.length) * 100}
              className="mt-1.5"
            />
          </div>

          <p className="text-center text-muted-foreground mb-2">
            סדרו את האותיות כדי לגלות את המילה:
          </p>
          <div
            className="text-center text-3xl font-extrabold tracking-widest text-primary bg-card border rounded-2xl py-5 px-2.5 mb-3 ltr:direction-ltr"
            dir="ltr"
            lang="en"
          >
            {scrambled}
          </div>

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
              placeholder="הקלידו את התשובה..."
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
            ref={feedbackRef}
            tabIndex={-1}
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
    </main>
  );
}
