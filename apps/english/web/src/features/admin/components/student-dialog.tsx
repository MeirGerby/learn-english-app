import type {
  GameKey,
  ProgressSummaryOutput,
  UserListItem,
} from '@learn-english/english-contract';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@learn-english/ui/components/ui/dialog';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '../../../lib/trpc';
import { bandLabel, formatDate, lastPracticeLabel } from '../lib/students';
import { LoadState } from './load-state';

const GAME_LABELS: Record<GameKey, string> = {
  memory: 'איים של זיכרון',
  customs: 'ביקורת דרכונים',
  rescue: 'חילוץ באוויר',
  hunt: 'שביל האותיות',
  radar: 'מכ״ם המילים',
  auction: 'בית המכירות',
  echo: 'תחנת הרדיו',
  vault: 'הכספת',
  clues: 'תיק בלשי',
  ladder: 'מגדל המילים',
  quiz: 'כרטיסיות וחידון',
  scramble: 'ערבוב מילים',
  fillBlank: 'השלמת משפטים',
  listening: 'אתגר האזנה',
  speedRound: 'סבב מהיר',
  wordMatch: 'התאמת מילים',
  typeWord: 'כתבו את המילה',
  sentenceBuilder: 'בניית משפטים',
};

export function StudentDialog({
  user,
  onClose,
}: {
  user: UserListItem | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      {user && (
        <DialogContent className="overflow-y-auto border-0 bg-card dark:bg-card">
          <DialogTitle className="ps-0 pe-10 break-all text-foreground dark:text-foreground">
            <bdi dir="ltr">{user.email}</bdi>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground dark:text-muted-foreground">
            {bandLabel(user)} · תרגול אחרון: {lastPracticeLabel(user)}
          </DialogDescription>
          <AccountFacts user={user} />
          {/* The BFF gives a practice summary for students only. */}
          {!user.isAdmin && <PracticeSummary userId={user.id} />}
        </DialogContent>
      )}
    </Dialog>
  );
}

function Facts({ items }: { items: [string, string | number][] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-2">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col-reverse rounded-2xl bg-accent p-3 text-center"
        >
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-lg font-black">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function AccountFacts({ user }: { user: UserListItem }) {
  const answers = user.totalCorrect + user.totalIncorrect;

  return (
    <Facts
      items={[
        ['ניקוד', user.totalScore],
        ['שיא רצף', user.bestStreak],
        [
          'תשובות נכונות',
          answers ? `${user.totalCorrect} מתוך ${answers}` : '-',
        ],
        ['הצטרפות', formatDate(user.createdAt)],
      ]}
    />
  );
}

function PracticeSummary({ userId }: { userId: string }) {
  const trpc = useTRPC();
  const summary = useQuery(
    trpc.dashboard.getStudentSummary.queryOptions({ userId }),
  );

  if (!summary.data) {
    return (
      <LoadState
        failed={summary.isError}
        onRetry={() => void summary.refetch()}
      />
    );
  }

  return <PracticeDetails summary={summary.data} />;
}

function PracticeDetails({ summary }: { summary: ProgressSummaryOutput }) {
  return (
    <>
      <Facts
        items={[
          ['מילים שתורגלו', summary.wordsPracticed],
          ['ימי תרגול השבוע', `${summary.practiceDaysThisWeek} מתוך 7`],
        ]}
      />

      <h3 className="mt-5 mb-1 font-bold">מילים שקשה לזכור</h3>
      {summary.weakWords.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          אין עדיין מספיק נתונים. מילה נכנסת לרשימה אחרי שלושה ניסיונות.
        </p>
      ) : (
        <ul>
          {summary.weakWords.map((word) => (
            <li
              key={word.wordId}
              className="flex items-center gap-3 border-t py-2 text-sm"
            >
              <span dir="ltr" lang="en" className="font-medium">
                {word.word}
              </span>
              <span className="flex-1 text-muted-foreground">
                {word.translation}
              </span>
              <span>
                {word.timesCorrect} מתוך {word.timesSeen}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-5 mb-1 font-bold">סבבים אחרונים</h3>
      {summary.recentSessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין סבבים שמורים.</p>
      ) : (
        <ul>
          {summary.recentSessions.map((session) => (
            <li
              key={session.id}
              className="flex items-center gap-3 border-t py-2 text-sm"
            >
              <span className="flex-1">{GAME_LABELS[session.game]}</span>
              <span>
                {session.correctCount} מתוך {session.totalCount}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDate(session.completedAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
