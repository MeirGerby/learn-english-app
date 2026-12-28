import { Link, useRouterState } from '@tanstack/react-router';
import {
  NotebookPen,
  Layers,
  Gamepad2,
  MessagesSquare,
  House,
  BookOpen,
} from 'lucide-react';

const ITEMS = [
  { to: '/', label: 'בית', icon: House, exact: true },
  { to: '/stories', label: 'סיפורים', icon: BookOpen, exact: false },
  { to: '/games/words', label: 'מילים', icon: Layers, exact: true },
  { to: '/grammar', label: 'דקדוק', icon: NotebookPen, exact: false },
  { to: '/lessons', label: 'שיחות', icon: MessagesSquare, exact: false },
  { to: '/games', label: 'משחקים', icon: Gamepad2, exact: false },
] as const;

export function MainNav() {
  const words = useRouterState({
    select: (s) => s.matches.some((m) => m.routeId === '/games/words'),
  });
  return (
    <nav aria-label="ניווט ראשי" className="main-nav">
      {ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{
            exact: exact || (words && to === '/games'),
            includeSearch: false,
          }}
          className="nav-item"
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
