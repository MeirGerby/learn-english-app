import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Textarea } from '@learn-english/ui/components/ui/textarea';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTRPC } from '../../../lib/trpc';
import { LoadState } from './load-state';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const EMPTY = {
  letter: 'A',
  title: '',
  story: '',
  word: '',
  translation: '',
  practicePrompt: '',
  imageUrl: '',
  audioUrl: '',
  published: false,
};

type Draft = typeof EMPTY;

export function LetterUnitsTab() {
  const trpc = useTRPC();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const units = useQuery(trpc.letterUnits.listForAdmin.queryOptions());

  const save = useMutation(
    trpc.letterUnits.save.mutationOptions({
      onSuccess: async () => {
        await units.refetch();
        alert(draft.published ? 'היחידה נשמרה ופורסמה.' : 'הטיוטה נשמרה.');
      },
      onError: () => alert('שמירת היחידה נכשלה. בדקו את הפרטים ונסו שוב.'),
    }),
  );

  const selectUnit = (letter: string) => {
    const unit = units.data?.find((item) => item.letter === letter);

    setDraft(
      unit
        ? {
            letter: unit.letter,
            title: unit.title,
            story: unit.story,
            word: unit.word,
            translation: unit.translation,
            practicePrompt: unit.practicePrompt,
            imageUrl: unit.imageUrl ?? '',
            audioUrl: unit.audioUrl ?? '',
            published: unit.published,
          }
        : { ...EMPTY, letter },
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;

    save.mutate({
      ...draft,
      imageUrl: draft.imageUrl.trim() || undefined,
      audioUrl: draft.audioUrl.trim() || undefined,
    });
  };

  return (
    <section className="mb-8 rounded-2xl border bg-card p-5">
      <header className="mb-4">
        <h2 className="text-xl font-bold">סטודיו ליחידות אותיות</h2>
        <p className="text-sm text-muted-foreground">
          ערכו סיפור, מילת עוגן ותרגול. רק יחידות שפורסמו יוצגו לתלמידים.
        </p>
      </header>

      <div
        className="mb-4 flex flex-wrap gap-2"
        dir="ltr"
        aria-label="בחירת אות"
      >
        {LETTERS.map((letter) => {
          const exists = units.data?.some((unit) => unit.letter === letter);

          return (
            <Button
              key={letter}
              type="button"
              variant={draft.letter === letter ? 'default' : 'outline'}
              className="h-11 min-w-11"
              onClick={() => selectUnit(letter)}
              aria-label={`עריכת אות ${letter}${exists ? ', קיימת יחידה' : ', יחידה חדשה'}`}
            >
              {letter}
              {exists ? ' •' : ''}
            </Button>
          );
        })}
      </div>

      {!units.data && (
        <LoadState
          failed={units.isError}
          onRetry={() => void units.refetch()}
        />
      )}

      <form onSubmit={submit} className="grid gap-3">
        <div>
          <label
            htmlFor="unit-title"
            className="mb-1 block text-sm font-semibold"
          >
            כותרת הסיפור
          </label>
          <Input
            id="unit-title"
            required
            maxLength={160}
            value={draft.title}
            onChange={(event) =>
              setDraft({ ...draft, title: event.target.value })
            }
          />
        </div>

        <div>
          <label
            htmlFor="unit-story"
            className="mb-1 block text-sm font-semibold"
          >
            תוכן הסיפור
          </label>
          <Textarea
            id="unit-story"
            required
            maxLength={12000}
            rows={7}
            value={draft.story}
            onChange={(event) =>
              setDraft({ ...draft, story: event.target.value })
            }
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="unit-word"
              className="mb-1 block text-sm font-semibold"
            >
              מילת עוגן באנגלית
            </label>
            <Input
              id="unit-word"
              required
              maxLength={80}
              dir="ltr"
              value={draft.word}
              onChange={(event) =>
                setDraft({ ...draft, word: event.target.value })
              }
            />
          </div>
          <div>
            <label
              htmlFor="unit-translation"
              className="mb-1 block text-sm font-semibold"
            >
              תרגום לעברית
            </label>
            <Input
              id="unit-translation"
              required
              maxLength={120}
              value={draft.translation}
              onChange={(event) =>
                setDraft({ ...draft, translation: event.target.value })
              }
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="unit-practice"
            className="mb-1 block text-sm font-semibold"
          >
            משימת תרגול קצרה
          </label>
          <Textarea
            id="unit-practice"
            required
            maxLength={1000}
            rows={3}
            value={draft.practicePrompt}
            onChange={(event) =>
              setDraft({ ...draft, practicePrompt: event.target.value })
            }
          />
          <p className="mt-1 text-xs text-muted-foreground">
            התשובה הנכונה לתרגול נבדקת מול מילת העוגן שהוגדרה למעלה.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="unit-image"
              className="mb-1 block text-sm font-semibold"
            >
              קישור לאיור (לא חובה)
            </label>
            <Input
              id="unit-image"
              type="url"
              dir="ltr"
              value={draft.imageUrl}
              onChange={(event) =>
                setDraft({ ...draft, imageUrl: event.target.value })
              }
            />
          </div>
          <div>
            <label
              htmlFor="unit-audio"
              className="mb-1 block text-sm font-semibold"
            >
              קישור לשמע (לא חובה)
            </label>
            <Input
              id="unit-audio"
              type="url"
              dir="ltr"
              value={draft.audioUrl}
              onChange={(event) =>
                setDraft({ ...draft, audioUrl: event.target.value })
              }
            />
          </div>
        </div>

        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={draft.published}
            onChange={(event) =>
              setDraft({ ...draft, published: event.target.checked })
            }
          />
          פרסום היחידה לתלמידים
        </label>

        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            className="h-11"
            disabled={save.isPending || !units.data}
          >
            {save.isPending
              ? 'שומר...'
              : draft.published
                ? 'שמירה ופרסום'
                : 'שמירת טיוטה'}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => setDraft({ ...EMPTY })}
          >
            יחידה חדשה
          </Button>
        </div>
      </form>

      {units.data && (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {units.data.map((unit) => (
            <li key={unit.id} className="rounded-xl border p-3">
              <button
                type="button"
                onClick={() => selectUnit(unit.letter)}
                className="flex w-full items-center justify-between text-start"
              >
                <span>
                  <bdi dir="ltr" className="font-bold">
                    {unit.letter}
                  </bdi>{' '}
                  · {unit.title}
                </span>
                <span className="text-xs text-muted-foreground">
                  {unit.published ? 'פורסם' : 'טיוטה'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
