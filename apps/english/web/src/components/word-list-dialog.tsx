import { SyncStatus } from '../hooks/use-sync-marks';
import { useContext, useEffect, useState } from 'react';
import { BookOpen, Check, ListTree, PencilLine } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@learn-english/ui/components/ui/dialog';
import {
  getBandLabel,
  getCategoryBand,
  getCategoryLabel,
  type CategoryKey,
  type WordEntry,
} from '@learn-english/english-contract';
import { loadWords } from '../lib/words';
import { useWordMarks, type WordFilter } from '../hooks/use-word-marks';
import { labels, marks, MarkIcon, WordFilters } from './word-filters';

interface WordListDialogProps {
  category: CategoryKey;
  onOpenChange?: (open: boolean) => void;
}

export function WordListDialog({
  category,
  onOpenChange,
}: WordListDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange}>
      <DialogTrigger
        type="button"
        className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-input bg-card hover:bg-accent text-sm font-medium whitespace-nowrap transition-colors"
      >
        <ListTree size={17} aria-hidden="true" />
        כל המילים
      </DialogTrigger>
      <DialogContent className="word-panel">
        <WordPanel key={category} category={category} />
      </DialogContent>
    </Dialog>
  );
}

function WordPanel({ category }: WordListDialogProps) {
  const syncStatus = useContext(SyncStatus);
  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [filter, setFilter] = useState<WordFilter>('all');
  const [editing, setEditing] = useState(false);
  const { counts, visible, statusOf, markWord, temporaryOnly } = useWordMarks(
    category,
    words ?? [],
    filter,
  );
  useEffect(() => {
    let cancelled = false;
    void loadWords(category).then((data) => {
      if (!cancelled) setWords(data);
    });
    return () => {
      cancelled = true;
    };
  }, [category]);

  return (
    <>
      <div className="word-heading">
        <DialogTitle>
          <BookOpen aria-hidden="true" />
          כל המילים · {getCategoryLabel(category)}
        </DialogTitle>
        <DialogDescription>
          {getBandLabel(getCategoryBand(category))} ·{' '}
          {words ? `${words.length} מילים` : 'טוען...'}
        </DialogDescription>
      </div>
      {syncStatus && !editing && (
        <p className="text-center text-sm" role="status">
          {syncStatus}
        </p>
      )}
      <WordFilters value={filter} counts={counts} onChange={setFilter} />
      <div className="word-toolbar">
        <button
          type="button"
          aria-pressed={editing}
          onClick={() => setEditing(!editing)}
        >
          {editing ? (
            <>
              <Check />
              סיום עריכה
            </>
          ) : (
            <>
              <PencilLine />
              עריכת סימונים
            </>
          )}
        </button>
        <span role="status">
          {temporaryOnly
            ? 'השמירה זמינה רק בלשונית זו'
            : editing
              ? syncStatus || 'השינויים נשמרים מיד בדפדפן הזה'
              : `מוצגות ${visible.length} מילים`}
        </span>
      </div>
      <div className="word-scroll" key={filter}>
        {!words ? (
          <p>טוען מילים...</p>
        ) : visible.length === 0 ? (
          <p>אין מילים בסינון הזה.</p>
        ) : (
          <ul>
            {visible.map((word) => {
              const current = statusOf(word);
              return (
                <li key={JSON.stringify([word.word, word.translation])}>
                  <span
                    className="word-state"
                    data-mark={current}
                    role="img"
                    aria-label={labels[current]}
                    title={labels[current]}
                  >
                    <MarkIcon mark={current} />
                  </span>
                  <div className="word-pair">
                    <bdi dir="ltr" lang="en">
                      {word.word}
                    </bdi>
                    <span>{word.translation}</span>
                  </div>
                  {editing && (
                    <div
                      className="mark-actions"
                      role="group"
                      aria-label={`סימון המילה ${word.word}`}
                    >
                      {marks.map((mark) => {
                        const label =
                          mark === 'unmarked' ? 'הסרת סימון' : labels[mark];
                        return (
                          <button
                            type="button"
                            key={mark}
                            data-mark={mark}
                            title={label}
                            aria-label={`${word.word} · ${label}`}
                            aria-pressed={current === mark}
                            onClick={() => markWord(word, mark)}
                          >
                            <MarkIcon mark={mark} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
