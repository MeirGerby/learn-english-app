import { Button } from '@learn-english/ui/components/ui/button';
import { cn } from '@learn-english/ui/lib/utils';
import { getRouteApi, Link } from '@tanstack/react-router';
import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TopBar } from '../../../components/top-bar';
import { useDocumentTitle } from '../../../hooks/use-document-title';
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
  // No letter, or one with no story yet, opens the first story.
  const index = Math.max(
    STORIES.findIndex((story) => story.letter === letter),
    0,
  );
  const story = STORIES[index]!;
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerButton = useRef<HTMLButtonElement>(null);

  return (
    <div className="app mx-auto max-w-2xl w-full px-4 py-6">
      <TopBar backTo={{ href: '/', label: '🏠 חזרה לדף הבית' }} />
      <main className="mt-6">
        <header className="mb-4">
          <h1 className="text-2xl font-bold mb-1">📖 לכל אות יש סיפור</h1>
          <p className="text-muted-foreground text-sm">
            בחרו אות באנגלית וגלו את הסיפור, הצורה והצליל שלה.
          </p>
        </header>

        <Button
          ref={pickerButton}
          aria-expanded={pickerOpen}
          aria-controls="letter-grid"
          variant="outline"
          className="mb-3 h-11 w-full justify-between sm:hidden"
          onClick={() => setPickerOpen(!pickerOpen)}
        >
          <span>בחירת אות</span>
          <bdi>
            {story.letter} {story.letter.toLowerCase()}
          </bdi>
        </Button>
        <nav
          id="letter-grid"
          aria-label="בחירת אות באנגלית"
          dir="ltr"
          className={cn(
            'grid-cols-6 sm:grid sm:grid-cols-9 gap-1.5 mb-4',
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
              className={cn(
                'flex h-11 items-center justify-center rounded-lg border font-bold',
                item.letter === story.letter
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card hover:bg-accent',
              )}
            >
              {item.letter}
            </Link>
          ))}
        </nav>

        <Story
          key={story.letter}
          story={story}
          previous={STORIES[index - 1]}
          next={STORIES[index + 1]}
        />
      </main>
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
  const svg = story.art[picture];
  // The life lesson from the notes, shown under the story.
  const message = story.notes.match(
    /^## (?:\d\. )?המסר[^\n]*\n([^#\n][^\n]*)/m,
  )?.[1];
  const showStory = tab === 'story' && story.body.length > 0;

  return (
    <article className="bg-card border rounded-2xl p-5">
      <header className="mb-4 flex items-center gap-3">
        <bdi lang="en" className="shrink-0 text-3xl font-black text-primary">
          {story.letter} {story.letter.toLowerCase()}
        </bdi>
        <h2 className="grow text-xl font-bold">{story.title}</h2>
        {svg && (
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
            alt={`איור לסיפור האות ${story.letter}`}
            className="size-16 object-contain sm:size-24"
          />
        )}
        {story.letter === 'A' && (
          <span
            role="img"
            aria-label="שני קרשים משופעים וקרש רוחבי יוצרים את האות A"
            className="relative h-14 w-14 shrink-0 rounded-xl bg-amber-50"
          >
            <span className="absolute left-5 top-2 h-10 w-1.5 rotate-[20deg] rounded bg-amber-800" />
            <span className="absolute right-5 top-2 h-10 w-1.5 -rotate-[20deg] rounded bg-amber-800" />
            <span className="absolute left-5 top-8 h-1.5 w-4 rounded bg-amber-600" />
          </span>
        )}
      </header>
      {story.art.length > 1 && (
        <Button
          variant="outline"
          className="mb-3"
          onClick={() => setPicture((picture + 1) % story.art.length)}
        >
          החלפת איור
        </Button>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="h-11"
          onClick={() =>
            playClip(
              `letter-${story.letter}`,
              LETTER_NAMES[story.letter.charCodeAt(0) - 65],
            )
          }
        >
          <Volume2 aria-hidden="true" />
          שמעו את שם האות
        </Button>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => playClip(`word-${story.word}`, story.word)}
        >
          <Volume2 aria-hidden="true" />
          שמעו את המילה <bdi lang="en">{story.word}</bdi>
        </Button>
      </div>
      {story.body.length > 0 && (
        <div className="flex gap-2 mb-4">
          {(['story', 'notes'] as const).map((value) => (
            <Button
              ref={value === 'notes' ? notesButton : undefined}
              key={value}
              variant={tab === value ? 'default' : 'outline'}
              aria-pressed={tab === value}
              className="flex-1 h-11"
              onClick={() => setTab(value)}
            >
              {value === 'story' ? 'הסיפור' : 'עוגני למידה'}
            </Button>
          ))}
        </div>
      )}

      <div className="leading-relaxed break-words">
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
  );
}
