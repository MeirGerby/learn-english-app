import { Button } from '@learn-english/ui/components/ui/button';
import { cn } from '@learn-english/ui/lib/utils';
import { getRouteApi, Link } from '@tanstack/react-router';
import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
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

function sayLetter(letter: string) {
  const name = LETTER_NAMES[letter.charCodeAt(0) - 'A'.charCodeAt(0)];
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

  useEffect(
    () => () => {
      if (canSpeak) window.speechSynthesis.cancel();
    },
    [],
  );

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

        <nav
          aria-label="בחירת אות באנגלית"
          dir="ltr"
          className="grid grid-cols-7 sm:grid-cols-9 gap-1.5 mb-6"
        >
          {STORIES.map((item) => (
            <Link
              key={item.letter}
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

        {/* The key starts every letter on its story tab and first picture. */}
        <Story key={story.letter} story={story} />

        <div className="flex gap-2.5 mt-6">
          {[
            { to: STORIES[index - 1], label: '→ הקודמת' },
            { to: STORIES[index + 1], label: 'הבאה ←' },
          ].map(({ to, label }) =>
            to ? (
              <Button
                key={label}
                asChild
                variant="outline"
                className="flex-1 h-11"
              >
                <Link to="/stories" search={{ letter: to.letter }}>
                  {label}
                </Link>
              </Button>
            ) : (
              <Button
                key={label}
                variant="outline"
                className="flex-1 h-11"
                disabled
              >
                {label}
              </Button>
            ),
          )}
        </div>
      </main>
    </div>
  );
}

function Story({ story }: { story: LetterStory }) {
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
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-bold text-primary mb-1">
            האות {story.letter}
          </p>
          <h2 className="text-xl font-bold">{story.title}</h2>
        </div>
        {canSpeak && (
          <Button
            variant="outline"
            className="h-11 shrink-0"
            onClick={() => sayLetter(story.letter)}
          >
            <Volume2 className="w-4 h-4 me-1.5" />
            שם האות
          </Button>
        )}
      </div>

      {svg ? (
        <div className="mb-4">
          {/* As an image, the SVG cannot run anything. */}
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
            alt={`איור לסיפור האות ${story.letter}`}
            className="w-full max-w-xs mx-auto rounded-xl"
          />
          {story.art.length > 1 && (
            <Button
              variant="outline"
              className="block mx-auto mt-2 h-11"
              onClick={() => setPicture((picture + 1) % story.art.length)}
            >
              החלפת איור
            </Button>
          )}
        </div>
      ) : (
        <p
          dir="ltr"
          lang="en"
          className="text-center text-7xl font-black text-primary mb-4"
        >
          {story.letter}
          {story.letter.toLowerCase()}
        </p>
      )}

      {story.body.length > 0 && (
        <div className="flex gap-2 mb-4">
          {(['story', 'notes'] as const).map((value) => (
            <Button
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
    </article>
  );
}
