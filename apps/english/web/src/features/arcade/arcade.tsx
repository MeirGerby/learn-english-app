import { useState, useRef } from 'react';
import { Link } from '@tanstack/react-router';
import {
  activities,
  getCategoryKeys,
  getCategoryKeysUpToBand,
  shuffle,
} from '@learn-english/english-contract';
import { ArrowRight, Check, Trophy, Star } from 'lucide-react';
import { usePlacement } from '../../context/placement-context';
import { useGameWords } from '../../hooks/use-game-words';
import { useActiveRound, useRoundFocus } from '../../hooks/use-active-round';
import { useDocumentTitle } from '../../hooks/use-document-title';
import { CategorySelect } from '../../components/category-select';
import { WordFilters } from '../../components/word-filters';
import { recordAnswer, recordGameCompleted } from '../../lib/user-stats';
import type { GameCategory, WordEntryWithId as Word } from '../../lib/words';
import { catalog } from './catalog';
import { Puzzle } from './puzzle';
import { encode, letters, sentenceGap, sentenceTokens } from './engine';
import './arcade.css';
type Game = keyof typeof catalog;
type Round = {
  deck: Word[];
  pool: Word[];
  category: GameCategory;
  start: number;
};
type Result = { word: Word; ok: boolean; points: number; solution?: string };
export function Arcade({ game }: { game: Game }) {
  const [title] = activities[game],
    { icon: Icon, description } = catalog[game];
  useDocumentTitle(title);
  const { unlockedBand } = usePlacement(),
    unlocked = getCategoryKeysUpToBand(unlockedBand);
  const {
    category,
    setCategory,
    filter,
    setFilter,
    counts,
    visible,
    ready,
    allWords,
  } = useGameWords(unlocked);
  const [round, setRound] = useState<Round>(),
    [answers, setAnswers] = useState<Result[]>([]),
    [index, setIndex] = useState(0);
  const current = round?.deck[index],
    feedback = answers[index],
    finished = !!round && !current;
  const lock = useRef(false);
  useActiveRound(!!current);
  const prompt = useRoundFocus<HTMLHeadingElement>(
    index,
    !!current && !feedback,
  );
  const message = useRoundFocus<HTMLDivElement>(feedback, !!feedback);
  const end = useRoundFocus<HTMLHeadingElement>(finished, finished);
  const score = answers.reduce((sum, a) => sum + a.points, 0),
    missed = answers.filter((a) => !a.ok).map((a) => a.word);
  function start(words: Word[], pool = allWords) {
    const deck = shuffle(words).slice(0, 6);
    if (!deck.length) return;
    setRound({
      deck,
      pool: shuffle(visible.length >= 6 ? visible : pool).slice(0, 100),
      category,
      start: Date.now(),
    });
    setAnswers([]);
    setIndex(0);
    lock.current = false;
  }
  function answer(ok: boolean, award = 10, solution?: string) {
    if (!current || !round || lock.current) return;
    lock.current = true;
    const points = ok ? award : 0,
      next = [...answers, { word: current, ok, points, solution }];
    setAnswers(next);
    const streak = ok ? next.length - 1 - next.findLastIndex((a) => !a.ok) : 0;
    void recordAnswer({
      word: current,
      correct: ok,
      points,
      currentStreak: streak,
    }).then(() => {
      if (next.length === round.deck.length)
        void recordGameCompleted(game, {
          category: round.category,
          correctCount: next.filter((a) => a.ok).length,
          totalCount: next.length,
          score: score + points,
          durationSeconds: Math.round((Date.now() - round.start) / 1000),
        });
    });
  }
  const playable = visible.filter((w) => {
    if (!letters(w.word).length) return false;
    if (game === 'sentenceBuilder') return sentenceTokens(w.example).length > 0;
    if (game === 'fillBlank') return sentenceGap(w) !== null;
    return true;
  });
  return (
    <main className={'arc-stage hue-' + game}>
      <Link className="arc-back" to="/games">
        <ArrowRight size={18} />
        לכל המשחקים
      </Link>
      <header>
        <span className="arc-badge">
          <Icon />
        </span>
        <h1>{title}</h1>
        {round && (
          <strong>
            <Star size={18} />
            {score} נק׳
          </strong>
        )}
      </header>
      {!round ? (
        <section className="arc-panel">
          <p>{description}</p>
          <CategorySelect
            categories={getCategoryKeys()}
            unlockedCategories={unlocked}
            value={category}
            onChange={setCategory}
          />
          <WordFilters value={filter} counts={counts} onChange={setFilter} />
          <p role="status">
            {!ready
              ? 'טוען מילים…'
              : playable.length
                ? playable.length + ' מילים לבחירה · עד 6 משימות בסבב'
                : 'אין מילים במסנן הזה. נסו לבחור קבוצה אחרת.'}
          </p>
          <button
            className="arc-primary"
            disabled={!ready || !playable.length}
            onClick={() => start(playable)}
          >
            מתחילים
          </button>
        </section>
      ) : current ? (
        <>
          <div
            className="arc-track"
            data-hold-update=""
            role="progressbar"
            aria-label={'משימה ' + (index + 1) + ' מתוך ' + round.deck.length}
            aria-valuenow={answers.length}
            aria-valuemin={0}
            aria-valuemax={round.deck.length}
          >
            {round.deck.map((w, i) => (
              <i
                key={i}
                className={
                  answers[i]
                    ? answers[i].ok
                      ? 'win'
                      : 'lose'
                    : i === index
                      ? 'here'
                      : ''
                }
              />
            ))}
          </div>
          <section className="arc-panel">
            <h2 ref={prompt} tabIndex={-1}>
              משימה {index + 1} מתוך {round.deck.length}
            </h2>
            {feedback ? (
              <div className="arc-reveal" ref={message} tabIndex={-1}>
                <strong>
                  {feedback.ok
                    ? 'כל הכבוד! עוד ' + feedback.points + ' נקודות'
                    : 'אפשר לנסות שוב בסוף הסבב'}
                </strong>
                <b lang="en" dir="ltr">
                  {current.word}
                </b>
                <p>{current.translation}</p>
                {game === 'vault' && (
                  <p>
                    קוד הכספת <bdi>{encode(current.word).slice(0, 4)}</bdi>
                  </p>
                )}
                {feedback.solution && (
                  <p>
                    {game === 'ladder' ? 'הסדר הנכון לפי אורך' : 'הפתרון'}{' '}
                    <bdi dir="ltr">{feedback.solution}</bdi>
                  </p>
                )}
                <p lang="en" dir="ltr">
                  {current.example}
                </p>
                <button
                  className="arc-primary"
                  onClick={() => {
                    lock.current = false;
                    setIndex(index + 1);
                  }}
                >
                  {index + 1 === round.deck.length ? 'לתוצאות' : 'ממשיכים'}
                </button>
              </div>
            ) : (
              <>
                <Puzzle
                  key={index}
                  game={game}
                  word={current}
                  pool={round.pool}
                  answer={answer}
                />
                <button className="arc-skip" onClick={() => answer(false)}>
                  לא בטוח/ה · גלו לי
                </button>
              </>
            )}
          </section>
        </>
      ) : (
        <section className="arc-panel">
          <Trophy className="arc-cup" />
          <h2 ref={end} tabIndex={-1}>
            הסבב הושלם!
          </h2>
          <p>
            {answers.length - missed.length} הצלחות מתוך {answers.length} ·{' '}
            {score} נקודות
          </p>
          {answers.map(({ word, ok }, i) => (
            <div className="arc-row" key={i}>
              {ok ? <Check /> : '↻'}
              <b dir="ltr">{word.word}</b>
              <span>{word.translation}</span>
            </div>
          ))}
          {missed.length > 0 && (
            <button
              className="arc-primary"
              onClick={() => start(missed, round.pool)}
            >
              חוזרים על {missed.length} מילים
            </button>
          )}
          <button className="arc-secondary" onClick={() => setRound(undefined)}>
            סבב חדש
          </button>
        </section>
      )}
    </main>
  );
}
