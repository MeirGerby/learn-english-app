import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@learn-english/ui/components/ui/button';
import { Textarea } from '@learn-english/ui/components/ui/textarea';
import { useTRPC } from '../../../lib/trpc';
import { LoadState } from './load-state';

type FeedbackItem = { id: string; text: string };

// The admin's own log of things to improve.
export function NotesTab() {
  const trpc = useTRPC();
  const [feedbackText, setFeedbackText] = useState('');

  const feedback = useQuery(trpc.feedback.list.queryOptions());
  const items = feedback.data ?? [];

  const createFeedback = useMutation(
    trpc.feedback.create.mutationOptions({
      onSuccess: async () => {
        setFeedbackText('');
        await feedback.refetch();
      },
      onError: () => alert('שמירת המשוב נכשלה. נסו שוב.'),
    }),
  );

  const removeFeedback = useMutation(
    trpc.feedback.remove.mutationOptions({
      onSuccess: () => feedback.refetch(),
      onError: () => alert('מחיקת המשוב נכשלה. נסו שוב.'),
    }),
  );

  const handleSubmitFeedback = (e: FormEvent) => {
    e.preventDefault();
    const text = feedbackText.trim();
    if (!text || createFeedback.isPending) return;
    createFeedback.mutate({ text });
  };

  const handleRemoveFeedback = (item: FeedbackItem) => {
    const snippet =
      item.text.length > 40 ? `${item.text.slice(0, 40)}...` : item.text;
    if (!window.confirm(`למחוק את המשוב "${snippet}"? לא ניתן לבטל פעולה זו.`))
      return;
    removeFeedback.mutate({ id: item.id });
  };

  return (
    <>
      <section className="bg-card border rounded-xl p-5 mb-8 shadow-sm">
        <form onSubmit={handleSubmitFeedback} className="flex flex-col gap-2">
          <label htmlFor="feedback-text" className="text-sm font-semibold">
            מה כדאי לשפר?
          </label>
          <Textarea
            id="feedback-text"
            required
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="תארו את הבאג, הרעיון או השיפור הנדרש..."
            className="min-h-24"
          />
          <Button
            type="submit"
            className="self-start mt-1"
            disabled={createFeedback.isPending}
          >
            {createFeedback.isPending ? 'שומרת...' : 'שמירת משוב'}
          </Button>
        </form>
      </section>

      {!feedback.data && (
        <LoadState
          failed={feedback.isError}
          onRetry={() => void feedback.refetch()}
        />
      )}

      <section className="mb-8">
        <h2 className="font-semibold text-lg mb-3">משובים ונושאים לטיפול</h2>
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="bg-card border rounded-lg p-4 flex flex-col gap-3"
            >
              <p className="text-sm whitespace-pre-wrap m-0">{item.text}</p>
              <div className="flex items-center justify-between border-t pt-2.5 text-xs text-muted-foreground flex-wrap gap-2">
                <span>
                  <span dir="ltr">{item.authorEmail}</span> ·{' '}
                  {new Date(item.createdAt).toLocaleString('he-IL')}
                </span>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => handleRemoveFeedback(item)}
                >
                  מחיקה
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
