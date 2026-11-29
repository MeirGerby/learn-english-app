import { Link } from '@tanstack/react-router';
import { Gamepad2, MessagesSquare, Route } from 'lucide-react';

const ITEMS = [
  { to: '/', label: 'המסלול', icon: Route, exact: true },
  { to: '/games', label: 'משחקים', icon: Gamepad2, exact: false },
  { to: '/lessons', label: 'שיעורים', icon: MessagesSquare, exact: false },
] as const;

// The main sections, fixed to the bottom of every page within thumb reach.
export function BottomNav() {
  return (
    <nav
      aria-label="ניווט ראשי"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-[34rem] gap-1 rounded-3xl bg-card p-2 shadow-[0_8px_30px_rgba(23,49,90,0.2)]"
    >
      {ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact, includeSearch: false }}
          className="flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl text-sm font-bold transition-colors"
          activeProps={{ className: 'bg-primary text-primary-foreground' }}
          inactiveProps={{
            className: 'text-muted-foreground hover:bg-accent',
          }}
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
