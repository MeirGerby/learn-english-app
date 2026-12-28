import { SyncStatus } from '../hooks/use-sync-marks';
import { useContext, useState } from 'react';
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
} from '@learn-english/english-contract';
import type { GameCategory } from '../lib/words';
import { useWordPool } from '../hooks/use-game-words';
import { useWordMarks, type WordFilter } from '../hooks/use-word-marks';
import { labels, marks, MarkIcon, WordFilters } from './word-filters';

interface WordListDialogProps {
  category: GameCategory;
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

export function WordPanel({
  category,
  standalone = false,
  onPlay,
}: WordListDialogProps & {
  standalone?: boolean;
  onPlay?: (filter: WordFilter) => void;
}) {
  const Title = standalone ? 'h1' : DialogTitle;
  const Description = standalone ? 'p' : DialogDescription;
  const syncStatus = useContext(SyncStatus);
  const { allWords: words, ready } = useWordPool(category);
  const [filter, setFilter] = useState<WordFilter>('all');
  const [limit, setLimit] = useState(100);
  const [editing, setEditing] = useState(standalone);
  const { counts, visible, statusOf, markWord, temporaryOnly } = useWordMarks(
    category,
    words,
    filter,
  );

  return (
    <>
      <div className="word-heading">
        <Title>
          <BookOpen aria-hidden="true" />
          כל המילים ·{' '}
          {category === 'mixed' ? 'כל הקטגוריות' : getCategoryLabel(category)}
        </Title>
        <Description>
          {category === 'mixed'
            ? 'תרגול משולב'
            : getBandLabel(getCategoryBand(category))}{' '}
          · {ready ? `${words.length} מילים` : 'טוען...'}
        </Description>
      </div>
      {syncStatus && !editing && (
        <p className="text-center text-sm" role="status">
          {syncStatus}
        </p>
      )}
      <WordFilters
        value={filter}
        counts={counts}
        onChange={(value) => {
          setFilter(value);
          setLimit(100);
        }}
      />
      <div className="word-toolbar">
        {onPlay && (
          <button
            disabled={!ready || !visible.length}
            onClick={() => onPlay(filter)}
          >
            משחק על הבחירה
          </button>
        )}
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
              : `נמצאו ${visible.length} מילים`}
        </span>
      </div>
      <div className="word-scroll" key={filter}>
        {!ready ? (
          <p>טוען מילים...</p>
        ) : visible.length === 0 ? (
          <p>אין מילים בסינון הזה.</p>
        ) : (
          <>
            <ul>
              {visible.slice(0, limit).map((word) => {
                const current = statusOf(word);
                return (
                  <li
                    key={JSON.stringify([
                      word.sourceCategory,
                      word.word,
                      word.translation,
                    ])}
                  >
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
                      <span>
                        {word.translation}
                        {word.sourceCategory && (
                          <small className="block text-xs">
                            {getCategoryLabel(word.sourceCategory)}
                          </small>
                        )}
                      </span>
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
            {visible.length > limit && (
              <button
                type="button"
                className="w-full min-h-12 font-bold text-primary"
                onClick={() => setLimit((n) => n + 100)}
              >
                הצגת עוד מילים ({visible.length - limit} נותרו)
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
