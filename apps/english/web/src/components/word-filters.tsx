import { Check, CircleDashed, X } from 'lucide-react';
import type { WordFilter, WordMark } from '../hooks/use-word-marks';
import './word-filters.css';

export const marks = ['known', 'unknown', 'unmarked'] as const;
export const labels = {
  all: 'הכול',
  known: 'יודע/ת',
  unknown: 'לא יודע/ת',
  unmarked: 'טרם סומן',
};
const icons = { known: Check, unknown: X, unmarked: CircleDashed };

export function MarkIcon({ mark }: { mark: WordMark }) {
  const Icon = icons[mark];
  return (
    <Icon
      className={'mark-icon ' + mark}
      aria-hidden="true"
      strokeWidth={mark === 'unmarked' ? 2 : 3}
    />
  );
}

export function WordFilters({
  value,
  onChange,
  counts,
}: {
  value: WordFilter;
  onChange: (filter: WordFilter) => void;
  counts?: Record<WordFilter, number>;
}) {
  return (
    <div
      role="group"
      aria-label="סינון לפי היכרות עם המילה"
      className="word-filters"
    >
      {(['all', ...marks] as const).map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          <span>
            {item !== 'all' && <MarkIcon mark={item} />}
            {labels[item]}
          </span>
          {counts && <b>{counts[item]}</b>}
        </button>
      ))}
    </div>
  );
}
