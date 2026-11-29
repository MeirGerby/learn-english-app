import type { UserListItem } from '@learn-english/english-contract';
import { StatusPill } from './status-pill';

// One student as a button that opens their details.
export function StudentRow({
  user,
  detail,
  onOpen,
}: {
  user: UserListItem;
  detail: string;
  onOpen: () => void;
}) {
  return (
    <li className="border-t first:border-t-0">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-1 py-2 text-start hover:bg-accent"
      >
        <span className="min-w-0 flex-1">
          {user.displayName && (
            <span className="block text-sm font-bold">{user.displayName}</span>
          )}
          <span className="block text-sm font-medium break-all underline underline-offset-4">
            <bdi dir="ltr">{user.email}</bdi>
          </span>
          <span className="block text-xs text-muted-foreground">{detail}</span>
        </span>
        <StatusPill user={user} />
      </button>
    </li>
  );
}
