import type { UserListItem } from '@learn-english/english-contract';
import { cn } from '@learn-english/ui/lib/utils';
import { getStatus, STATUS_LABELS, type StudentStatus } from '../lib/students';

const STYLES: Record<StudentStatus, string> = {
  active: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-100',
  quiet: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
  undated: 'bg-secondary text-secondary-foreground',
  new: 'bg-secondary text-secondary-foreground',
};

export function StatusPill({ user }: { user: UserListItem }) {
  const status = getStatus(user);

  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap',
        STYLES[status],
      )}
    >
      {user.isAdmin ? 'ניהול' : STATUS_LABELS[status]}
    </span>
  );
}
