import {
  getBandLabel,
  type UserListItem,
} from '@learn-english/english-contract';
import { cn } from '@learn-english/ui/lib/utils';
import {
  bandLabel,
  getStatus,
  lastPracticeLabel,
  needsAttention,
} from '../lib/students';
import { StudentRow } from './student-row';

const BANDS = [1, 2, 3, undefined] as const;

export function OverviewTab({
  users,
  onOpen,
}: {
  users: UserListItem[];
  onOpen: (user: UserListItem) => void;
}) {
  // Admin accounts are not students, so they stay out of every count.
  const students = users.filter((user) => !user.isAdmin);
  const attention = students.filter(needsAttention);
  const numbers: [string, number][] = [
    ['תלמידים רשומים', students.length],
    [
      'תרגלו ב-7 הימים האחרונים',
      students.filter((s) => getStatus(s) === 'active').length,
    ],
    [
      'לא פעילים שבוע ומעלה',
      students.filter((s) => getStatus(s) === 'quiet').length,
    ],
    ['ממתינים למבחן רמה', students.filter((s) => !s.placementBand).length],
  ];

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {numbers.map(([label, value], index) => (
          <div
            key={label}
            className={cn(
              'flight-card flex flex-col-reverse p-4 text-center',
              index === 0 && 'bg-[#17315a] text-white',
            )}
          >
            <dt
              className={cn(
                'text-xs',
                index === 0 ? 'text-[#a9d3f7]' : 'text-muted-foreground',
              )}
            >
              {label}
            </dt>
            <dd className="text-4xl font-black">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="flight-card p-5">
          <h2 className="mb-2 text-lg font-bold">דורש תשומת לב</h2>
          {attention.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {students.length === 0
                ? 'עדיין אין תלמידים רשומים.'
                : 'כולם תרגלו לאחרונה ועברו מבחן רמה.'}
            </p>
          ) : (
            <ul>
              {attention.map((user) => (
                <StudentRow
                  key={user.id}
                  user={user}
                  detail={`${bandLabel(user)} · ${lastPracticeLabel(user)}`}
                  onOpen={() => onOpen(user)}
                />
              ))}
            </ul>
          )}
        </section>

        <section className="flight-card p-5">
          <h2 className="mb-3 text-lg font-bold">התפלגות רמות</h2>
          <ul className="flex flex-col gap-3">
            {BANDS.map((band) => {
              const count = students.filter(
                (s) => s.placementBand === band,
              ).length;

              return (
                <li key={band ?? 'none'} className="flex items-center gap-3">
                  <span className="w-28 shrink-0 text-sm">
                    {band ? getBandLabel(band) : 'לא נבחן'}
                  </span>
                  <span aria-hidden="true" className="flex-1">
                    <span
                      className="block h-4 rounded-full bg-teal-path"
                      style={{
                        width: `${(count / Math.max(students.length, 1)) * 100}%`,
                      }}
                    />
                  </span>
                  <span className="w-6 text-center font-bold">{count}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
