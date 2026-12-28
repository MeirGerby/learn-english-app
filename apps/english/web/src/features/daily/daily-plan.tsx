import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Gamepad2,
  NotebookPen,
  ChevronLeft,
  CheckCircle2,
} from 'lucide-react';
import {
  WORD_DATA,
  getCategoryKeysUpToBand,
  dailyWords,
  dailyKey,
  dailyCount,
  dailyGoal,
  learningDay,
  nextGame,
  nextLetter,
  type GrammarState,
  type WordEntry,
} from '@learn-english/english-contract';
import { useTRPC } from '../../lib/trpc';
import { useWordMarks } from '../../hooks/use-word-marks';
import { usePlacement } from '../../context/placement-context';
import './daily.css';

export function useDailySave() {
  const t = useTRPC(),
    client = useQueryClient(),
    key = t.grammar.progress.queryKey();
  return useMutation(
    t.grammar.update.mutationOptions({
      onSuccess: async (result) => {
        await client.cancelQueries({ queryKey: key });
        client.setQueryData(key, (old) =>
          old && old.revision > result.revision ? old : result,
        );
      },
      onError: () => {
        void client.invalidateQueries({ queryKey: key });
      },
    }),
  );
}
function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  return now;
}
export function StoryRead({ letter }: { letter: string }) {
  const t = useTRPC(),
    progress = useQuery(t.grammar.progress.queryOptions()),
    save = useDailySave();
  const lastRead = progress.data?.state.daily?.stories[letter];
  const today = learningDay(useClock());
  const read = lastRead === today;
  return (
    <div className="daily-read">
      <button
        disabled={read || save.isPending || !progress.data}
        onClick={() => save.mutate({ action: 'readStory', letter })}
      >
        <CheckCircle2 size={18} />
        {read
          ? 'הסיפור נקרא'
          : save.isPending
            ? 'שומר…'
            : lastRead != null
              ? 'סיימתי לקרוא שוב'
              : 'סיימתי לקרוא'}
      </button>
      <Link to="/">לתוכנית היומית</Link>
      {save.isError && <p role="alert">השמירה לא הושלמה. נסו שוב.</p>}
    </div>
  );
}
function answers(word: WordEntry, pool: WordEntry[], day: number) {
  const choices = [word.translation];
  const seed = Array.from(word.word).reduce((n, c) => n + c.charCodeAt(0), day);
  for (let i = 0; i < pool.length && choices.length < 4; i++) {
    const w = pool[(i + seed) % pool.length];
    if (
      w.word.toLowerCase() !== word.word.toLowerCase() &&
      !choices.includes(w.translation)
    )
      choices.push(w.translation);
  }
  const split = seed % choices.length;
  return [...choices.slice(split), ...choices.slice(0, split)];
}
export function DailyPlan({ state }: { state: GrammarState }) {
  const t = useTRPC(),
    { unlockedBand, mustTakeTest } = usePlacement();
  const summary = useQuery(
    t.progress.getMySummary.queryOptions(undefined, {
      refetchOnMount: 'always',
      refetchInterval: 60000,
    }),
  );
  const letters = useQuery(
    t.letterUnits.getProgress.queryOptions(undefined, {
      refetchInterval: 60000,
    }),
  );
  const now = useClock();
  const day = learningDay(now);
  const pool = useMemo(
    () =>
      getCategoryKeysUpToBand(unlockedBand).flatMap((sourceCategory) =>
        WORD_DATA[sourceCategory].map((w) => ({ ...w, sourceCategory })),
      ),
    [unlockedBand],
  );
  const { statusOf } = useWordMarks('mixed', pool, 'all');
  const plan = useMemo(
    () => dailyWords(pool, statusOf, state, summary.data?.weakWords ?? [], day),
    [pool, statusOf, state, summary.data, day],
  );
  const [result, setResult] = useState<{ word: WordEntry; ok: boolean }>();
  const save = useDailySave();
  const count = dailyCount(state, day);
  const target = plan[0];
  const letter = nextLetter(
    letters.data?.completed ?? [],
    state,
    target?.word.word,
    day,
  );
  const readToday = Object.keys(state.daily?.stories ?? {}).find(
    (k) => state.daily?.stories[k] === day,
  );
  const sessions = summary.data?.recentSessions ?? [];
  const { activity, reason } = nextGame(sessions, unlockedBand, day);
  const played = sessions.some((s) => learningDay(s.completedAt) === day);
  const review = Object.values(state.review),
    wrong = review.filter((r) => !r.step).length,
    due = review.filter((r) => r.step && r.time <= now).length;
  const practiced = state.history.some((h) => learningDay(h.at) === day);
  const grammarView = wrong
    ? 'review'
    : due
      ? 'daily'
      : state.last
        ? 'quiz/' + state.last
        : 'path';
  const done = [count >= dailyGoal, !!readToday, practiced, played].filter(
    Boolean,
  ).length;
  const pending = summary.isPending || letters.isPending;
  return (
    <section className="daily">
      <div className="line">
        <h2>התוכנית שלי להיום</h2>
        <small>{done} מתוך 4 תחומים תורגלו</small>
      </div>
      <div className="card list">
        <div className="daily-quiz">
          <div className="line">
            <h3>אתגר המילים</h3>
            <small>
              {count} מתוך {dailyGoal} מילים
            </small>
          </div>
          {result ? (
            <div role="status">
              <p>
                <strong>{result.ok ? 'נכון!' : 'ננסה שוב.'}</strong>{' '}
                <bdi lang="en">{result.word.word}</bdi> ·{' '}
                {result.word.translation}
              </p>
              <p dir="ltr" lang="en">
                {result.word.example}
              </p>
              <button onClick={() => setResult(undefined)}>
                {count >= dailyGoal ? 'סיום' : 'המשך'}
              </button>
            </div>
          ) : pending ? (
            <p>מכינים את התרגול שלך…</p>
          ) : target ? (
            <>
              <p>{target.reason}</p>
              <h3 dir="ltr" lang="en">
                {target.word.word}
              </h3>
              <div className="daily-answers">
                {answers(target.word, pool, day).map((choice) => (
                  <button
                    key={choice}
                    disabled={save.isPending}
                    onClick={() => {
                      const key = dailyKey(target.word);
                      save.mutate(
                        {
                          action: 'dailyWord',
                          key,
                          choice,
                          previous: state.daily?.words[key]?.at ?? null,
                        },
                        {
                          onSuccess: () =>
                            setResult({
                              word: target.word,
                              ok: choice === target.word.translation,
                            }),
                        },
                      );
                    }}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p>השלמת את אתגר המילים להיום!</p>
          )}
          {save.isError && (
            <p role="alert">
              התשובה לא אושרה. בדקו את החיבור ואת השאלה המעודכנת.
            </p>
          )}
          {(summary.isError || letters.isError) && (
            <small>
              חלק מהנתונים לא נטענו. ההמלצות מבוססות על הנתונים הזמינים.
            </small>
          )}
        </div>
        <Link className="item" to="/grammar" search={{ view: grammarView }}>
          <span className="disc">
            <NotebookPen />
          </span>
          <span>
            דקדוק {practiced && '✓'}
            <small>
              {wrong
                ? wrong === 1
                  ? 'שאלה אחת שבה הייתה טעות'
                  : wrong + ' שאלות שבהן הייתה טעות'
                : due
                  ? due === 1
                    ? 'שאלה אחת שהגיע הזמן לחזור עליה'
                    : due + ' שאלות שהגיע הזמן לחזור עליהן'
                  : state.last
                    ? 'ממשיכים מהשאלה השמורה'
                    : 'לשיעור הבא במסלול'}
            </small>
          </span>
          <ChevronLeft className="push" />
        </Link>
        <Link
          className="item"
          to="/stories"
          search={{ letter: readToday ?? letter }}
        >
          <span className="disc">
            <BookOpen />
          </span>
          <span>
            סיפור האות {readToday ?? letter} {readToday && '✓'}
            <small>
              {readToday
                ? 'סיימת לקרוא היום'
                : target?.word.word.toUpperCase().startsWith(letter)
                  ? 'כמו במילה ' + target.word.word
                  : 'המשך הקריאה שלך'}
            </small>
          </span>
          <ChevronLeft className="push" />
        </Link>
        <Link
          className="item"
          to={mustTakeTest ? '/placement-test' : activity[1]}
        >
          <span className="disc">
            <Gamepad2 />
          </span>
          <span>
            {mustTakeTest ? 'מבחן רמה' : activity[0]} {played && '✓'}
            <small>
              {mustTakeTest
                ? 'כדי להתאים לך משחקים'
                : played
                  ? 'השלמת סבב היום · ' + reason
                  : reason}
            </small>
          </span>
          <ChevronLeft className="push" />
        </Link>
      </div>
    </section>
  );
}
