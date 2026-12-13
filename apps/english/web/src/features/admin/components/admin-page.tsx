import type { UserListItem } from '@learn-english/english-contract';
import { cn } from '@learn-english/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { TopBar } from '../../../components/top-bar';
import { useAuth } from '../../../context/auth-context';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useTRPC } from '../../../lib/trpc';
import { ContentTab } from './content-tab';
import { LetterUnitsTab } from './letter-units-tab';
import { LoadState } from './load-state';
import { NotesTab } from './notes-tab';
import { OverviewTab } from './overview-tab';
import { StudentDialog } from './student-dialog';
import { StudentsTab } from './students-tab';

const TABS = [
  ['overview', 'סקירה'],
  ['students', 'תלמידים'],
  ['content', 'תוכן'],
  ['letters', 'יחידות אותיות'],
  ['notes', 'יומן שיפורים'],
] as const;

type Tab = (typeof TABS)[number][0];

export function AdminPage() {
  useDocumentTitle('ניהול');
  const { admin } = useAuth();

  if (!admin) {
    return (
      <div className="app mx-auto max-w-xl w-full px-4 py-6">
        <TopBar />
        <p className="text-center text-muted-foreground py-12">
          אין לכם הרשאה לגשת לאזור זה.
        </p>
      </div>
    );
  }

  // The BFF refuses every admin request from anyone else too.
  return <ControlTower />;
}

function ControlTower() {
  const trpc = useTRPC();
  const users = useQuery(trpc.dashboard.listUsers.queryOptions());
  const [tab, setTab] = useState<Tab>('overview');
  const [selected, setSelected] = useState<UserListItem | null>(null);

  const usersState = (
    <LoadState failed={users.isError} onRetry={() => void users.refetch()} />
  );

  return (
    <div className="app mx-auto max-w-4xl w-full px-4 py-6">
      <TopBar />
      <main>
        <header className="mt-4">
          <h1 className="text-2xl font-black">מגדל הפיקוח</h1>
          <p className="text-sm text-muted-foreground">
            מה קורה עכשיו, ולמי כדאי לשים לב.
          </p>
        </header>

        <nav
          aria-label="אזורי הניהול"
          className="flight-card my-4 flex gap-1.5 overflow-x-auto rounded-2xl p-1.5"
        >
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                'min-h-11 flex-1 cursor-pointer rounded-xl px-3 text-sm font-bold whitespace-nowrap',
                tab === key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent',
              )}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === 'overview' &&
          (users.data ? (
            <OverviewTab users={users.data} onOpen={setSelected} />
          ) : (
            usersState
          ))}
        {tab === 'students' &&
          (users.data ? (
            <StudentsTab users={users.data} onOpen={setSelected} />
          ) : (
            usersState
          ))}
        {tab === 'content' && <ContentTab />}
        {tab === 'letters' && <LetterUnitsTab />}
        {tab === 'notes' && <NotesTab />}
      </main>

      <StudentDialog user={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
