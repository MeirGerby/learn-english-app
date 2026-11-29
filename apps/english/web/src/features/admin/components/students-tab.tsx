import type { UserListItem } from '@learn-english/english-contract';
import { Input } from '@learn-english/ui/components/ui/input';
import { useState } from 'react';
import { bandLabel, lastPracticeLabel } from '../lib/students';
import { StudentRow } from './student-row';

// Every registered account, admins included.
export function StudentsTab({
  users,
  onOpen,
}: {
  users: UserListItem[];
  onOpen: (user: UserListItem) => void;
}) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const shown = users.filter((user) =>
    `${user.email} ${user.displayName ?? ''}`.toLowerCase().includes(term),
  );

  return (
    <section className="flight-card p-4">
      <Input
        type="search"
        aria-label="חיפוש משתמש"
        placeholder="חיפוש לפי אימייל או שם"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-11"
      />
      <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        מוצגים {shown.length} מתוך {users.length} חשבונות
      </p>
      {shown.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          לא נמצאו משתמשים.
        </p>
      ) : (
        <ul className="mt-1">
          {shown.map((user) => (
            <StudentRow
              key={user.id}
              user={user}
              detail={`${bandLabel(user)} · ${user.totalScore} נק׳ · ${lastPracticeLabel(user)}`}
              onOpen={() => onOpen(user)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
