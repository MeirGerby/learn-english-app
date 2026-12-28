import { StoryRead } from '../../daily/daily-plan';
import './stories.css';
import { Button } from '@learn-english/ui/components/ui/button';
import { cn } from '@learn-english/ui/lib/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { Images, ChevronDown, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../../context/auth-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useTRPC } from '../../../lib/trpc';
import { STORIES, type LetterStory } from '../lib/stories';
import { Inline, Notes } from './story-text';

const routeApi = getRouteApi('/stories');

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

// How each letter's name is read aloud, so "A" is not read as the article.
const LETTER_NAMES = [
  'ay',
  'bee',
  'see',
  'dee',
  'ee',
  'eff',
  'gee',
  'aitch',
  'eye',
  'jay',
  'kay',
  'ell',
  'em',
  'en',
  'oh',
  'pee',
  'cue',
  'ar',
  'ess',
  'tee',
  'you',
  'vee',
  'double you',
  'ex',
  'why',
  'zee',
];

function speak(name: string | undefined) {
  if (!canSpeak || !name) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(name);
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}

export function StoriesPage() {
  useDocumentTitle('סיפורי האותיות');
  const { letter } = routeApi.useSearch();
  const trpc = useTRPC();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const publishedUnits = useQuery(
    trpc.letterUnits.listPublished.queryOptions(),
  );
  const letterProgress = useQuery(
    trpc.letterUnits.getProgress.queryOptions(undefined, {
      enabled: Boolean(user),
    }),
  );
  const submitPractice = useMutation(
    trpc.letterUnits.submitPractice.mutationOptions({
      onSuccess: (data) =>
        queryClient.setQueryData(trpc.letterUnits.getProgress.queryKey(), {
          completed: data.completed,
        }),
    }),
  );

  // No letter, or one with no story yet, opens the first story.
  const index = Math.max(
    STORIES.findIndex((story) => story.letter === letter),
    0,
  );
  const story = STORIES[index]!;
  const publishedUnit = publishedUnits.data?.find(
    (unit) => unit.letter === story.letter,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerButton = useRef<HTMLButtonElement>(null);

  return (
    <main className="shell story-page">
      <header className="story-intro">
        <div>
          <h1>
            לכל אות יש סיפור<span>.</span>
          </h1>
          <p>בחרו אות באנגלית וגלו את הסיפור, הצורה והצליל שלה.</p>
        </div>
        <span className="alphabet-mark" dir="ltr" aria-hidden="true">
          A<span>✦</span>Z
        </span>
      </header>

      <Button
        ref={pickerButton}
        aria-expanded={pickerOpen}
        aria-controls="letter-grid"
        variant="outline"
        className="mb-3 h-11 w-full justify-between sm:hidden"
        onClick={() => setPickerOpen(!pickerOpen)}
      >
        <span className="flex items-center gap-2">
          <ChevronDown size={18} />
          בחירת אות
        </span>
        <bdi>
          {story.letter} {story.letter.toLowerCase()}
        </bdi>
      </Button>
      <nav
        id="letter-grid"
        aria-label="בחירת אות באנגלית"
        dir="ltr"
        className={cn(
          'alphabet-grid grid-cols-6 sm:grid',
          pickerOpen ? 'grid' : 'hidden',
        )}
      >
        {STORIES.map((item) => (
          <Link
            key={item.letter}
            onClick={() => {
              if (pickerOpen) {
                setPickerOpen(false);
                pickerButton.current?.focus();
              }
            }}
            to="/stories"
            search={{ letter: item.letter }}
            aria-current={item.letter === story.letter ? 'page' : undefined}
            className="alphabet-letter"
          >
            {item.letter}
          </Link>
        ))}
      </nav>

      {publishedUnit ? (
        <PublishedLetterUnit
          key={publishedUnit.id}
          unit={publishedUnit}
          signedIn={Boolean(user)}
          completed={Boolean(
            letterProgress.data?.completed.includes(
              `letter-unit:${story.letter}`,
            ),
          )}
          saving={submitPractice.isPending}
          onSubmit={(answer) =>
            submitPractice.mutateAsync({ letter: story.letter, answer })
          }
        />
      ) : (
        <Story
          key={story.letter}
          story={story}
          previous={STORIES[index - 1]}
          next={STORIES[index + 1]}
        />
      )}
      {user && <StoryRead key={user.id + story.letter} letter={story.letter} />}
    </main>
  );
}

function PublishedLetterUnit({
  unit,
  signedIn,
  completed,
  saving,
  onSubmit,
}: {
  unit: {
    letter: string;
    title: string;
    story: string;
    word: string;
    translation: string;
    practicePrompt: string;
    imageUrl?: string;
    audioUrl?: string;
  };
  signedIn: boolean;
  completed: boolean;
  saving: boolean;
  onSubmit: (answer: string) => Promise<{
    isCorrect: boolean;
    completed: string[];
  }>;
}) {
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<
    'correct' | 'incorrect' | 'error' | null
  >(null);

  async function checkAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signedIn || saving || !answer.trim()) return;

    setFeedback(null);
    try {
      const result = await onSubmit(answer);
      setFeedback(result.isCorrect ? 'correct' : 'incorrect');
      if (result.isCorrect) setAnswer('');
    } catch {
      setFeedback('error');
    }
  }

  return (
    <div className="reading-layout">
      <aside className="letter-panel unit-picture" aria-label="איור היחידה">
        <div className="story-picture">
          {unit.imageUrl ? (
            <img src={unit.imageUrl} alt={`איור לסיפור האות ${unit.letter}`} />
          ) : (
            <bdi className="unit-glyph" dir="ltr">
              {unit.letter}
              {unit.letter.toLowerCase()}
            </bdi>
          )}
        </div>
      </aside>
      <article className="reader">
        <header className="mb-4 flex items-center gap-3">
          <bdi dir="ltr" className="text-3xl font-black text-primary">
            {unit.letter} {unit.letter.toLowerCase()}
          </bdi>
          <h2 className="text-xl font-bold">{unit.title}</h2>
        </header>
        <div className="reader-text whitespace-pre-wrap">{unit.story}</div>
        {unit.audioUrl && (
          <a
            href={unit.audioUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold underline-offset-4 hover:underline"
          >
            האזנה להקלטה
          </a>
        )}
        <details className="mt-5 rounded-xl bg-muted p-4">
          <summary className="cursor-pointer font-bold">
            רמז: חשיפת מילת העוגן
          </summary>
          <p dir="ltr" className="mt-2 text-xl font-bold">
            {unit.word}
          </p>
          <p>{unit.translation}</p>
        </details>
        <form
          onSubmit={(event) => void checkAnswer(event)}
          className="mt-4 rounded-xl border p-4"
        >
          <h3 className="font-bold">תרגול קצר</h3>
          <p className="mt-1">{unit.practicePrompt}</p>
          <label
            htmlFor="letter-practice-answer"
            className="mt-3 block text-sm font-semibold"
          >
            כתבו באנגלית את מילת העוגן
          </label>
          <input
            id="letter-practice-answer"
            type="text"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
              setFeedback(null);
            }}
            disabled={!signedIn || saving}
            className={cn(
              'mt-1 min-h-11 w-full rounded-lg border',
              'bg-background px-3 text-left',
            )}
            placeholder="Type the word"
          />
          <Button
            type="submit"
            className="mt-3 h-11"
            disabled={!signedIn || saving || !answer.trim()}
          >
            {saving ? 'בודקים ושומרים...' : 'בדיקת תשובה'}
          </Button>
          {feedback === 'correct' && (
            <p role="status" className="mt-3 font-semibold text-primary">
              תשובה נכונה! כל הכבוד. ההתקדמות נשמרה. ✓
            </p>
          )}
          {feedback === 'incorrect' && (
            <p role="status" className="mt-3 text-sm text-destructive">
              עדיין לא. נסו שוב ושימו לב לאיות של מילת העוגן.
            </p>
          )}
          {feedback === 'error' && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              לא הצלחנו לבדוק ולשמור את התשובה. נסו שוב.
            </p>
          )}
          {!signedIn && (
            <p className="mt-3 text-sm text-muted-foreground">
              <Link to="/login" className="font-semibold underline">
                התחברו
              </Link>{' '}
              כדי לתרגל ולשמור את ההתקדמות.
            </p>
          )}
          {completed && (
            <p className="mt-3 text-sm font-semibold text-primary">
              היחידה הושלמה בעבר. אפשר לתרגל שוב!
            </p>
          )}
        </form>
        <footer className="mt-4">
          <Link
            to="/games"
            className={cn(
              'inline-flex min-h-11 items-center font-semibold underline',
              'underline-offset-4',
            )}
          >
            מעבר למשחקי התרגול
          </Link>
        </footer>
      </article>
    </div>
  );
}

function Story({
  story,
  previous,
  next,
}: {
  story: LetterStory;
  previous: LetterStory | undefined;
  next: LetterStory | undefined;
}) {
  const activeClip = useRef<HTMLAudioElement | null>(null);
  useEffect(
    () => () => {
      activeClip.current?.pause();
      activeClip.current = null;
      if (canSpeak) window.speechSynthesis.cancel();
    },
    [],
  );

  function playClip(file: string, fallback: string | undefined) {
    activeClip.current?.pause();
    if (canSpeak) window.speechSynthesis.cancel();
    const clip = new Audio(
      `${import.meta.env.BASE_URL}story-audio/${file}.wav`,
    );
    activeClip.current = clip;
    void clip.play().catch(() => {
      if (activeClip.current === clip) speak(fallback);
    });
  }

  const notesButton = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<'story' | 'notes'>('story');
  const [picture, setPicture] = useState(0);
  const svg = story.art[picture - 1];
  // The life lesson from the notes, shown under the story.
  const message = story.notes.match(
    /^## (?:\d\. )?המסר[^\n]*\n([^#\n][^\n]*)/m,
  )?.[1];
  const showStory = tab === 'story' && story.body.length > 0;

  return (
    <div className="reading-layout">
      <aside className="letter-panel" aria-label="איור והגייה">
        <div className="story-picture">
          <img
            key={picture}
            src={
              svg
                ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
                : `${import.meta.env.BASE_URL}story-art/${story.letter}.webp`
            }
            alt={
              svg
                ? `איור לצורת האות ${story.letter}`
                : story.letter === 'A'
                  ? 'שני קרשים משופעים וקרש רוחבי יוצרים את האות A'
                  : `איור לסיפור ${story.title}`
            }
          />
          {story.art.length > 0 && (
            <button
              className="art-toggle"
              onClick={() => setPicture((picture + 1) % (story.art.length + 1))}
            >
              <Images size={17} aria-hidden="true" /> החלפת איור
              <bdi dir="ltr">
                {picture + 1}/{story.art.length + 1}
              </bdi>
            </button>
          )}
        </div>
        <div className="letter-audio">
          <bdi className="letter-pair" lang="en" dir="ltr">
            {story.letter}
            {story.letter.toLowerCase()}
          </bdi>
          <div>
            <button
              onClick={() =>
                playClip(
                  `letter-${story.letter}`,
                  LETTER_NAMES[story.letter.charCodeAt(0) - 65],
                )
              }
            >
              <Volume2 aria-hidden="true" />
              שמעו את שם האות
            </button>
            <button onClick={() => playClip(`word-${story.word}`, story.word)}>
              <Volume2 aria-hidden="true" />
              שמעו את המילה <bdi lang="en">{story.word}</bdi>
            </button>
          </div>
        </div>
      </aside>
      <article className="reader">
        <header>
          <span className="letter-label">האות {story.letter}</span>
          <h2>{story.title}</h2>
        </header>
        {story.body.length > 0 && (
          <div className="reader-tabs">
            {(['story', 'notes'] as const).map((value) => (
              <button
                ref={value === 'notes' ? notesButton : undefined}
                key={value}
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
              >
                {value === 'story' ? 'הסיפור' : 'עוגני למידה'}
              </button>
            ))}
          </div>
        )}

        <div className="reader-text">
          {showStory ? (
            <div className="flex flex-col gap-3">
              {story.body.map((paragraph, i) => (
                <p key={i} className="whitespace-pre-line">
                  <Inline text={paragraph} />
                </p>
              ))}
              {message && (
                <blockquote className="border-s-4 border-primary ps-3 mt-2">
                  <Inline text={message} />
                </blockquote>
              )}
            </div>
          ) : (
            <Notes text={story.notes} />
          )}
        </div>
        <footer className="mt-6 flex flex-wrap gap-2 border-t pt-4">
          {showStory && (
            <Button
              variant="outline"
              className="h-11"
              onClick={() => {
                setTab('notes');
                notesButton.current?.focus();
                notesButton.current?.scrollIntoView({ block: 'center' });
              }}
            >
              מה למדנו על {story.letter}?
            </Button>
          )}
          {next && (
            <Button asChild className="h-11">
              <Link to="/stories" search={{ letter: next.letter }}>
                לסיפור של {next.letter}
              </Link>
            </Button>
          )}
          {previous && (
            <Button asChild variant="ghost" className="h-11">
              <Link to="/stories" search={{ letter: previous.letter }}>
                חזרה לסיפור של {previous.letter}
              </Link>
            </Button>
          )}
        </footer>
      </article>
    </div>
  );
}
