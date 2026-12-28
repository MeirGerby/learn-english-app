import { Link } from '@tanstack/react-router';
import {
  GraduationCap,
  Gamepad2,
  MessagesSquare,
  House,
  BookOpen,
} from 'lucide-react';

const ITEMS = [
  { to: '/', label: 'בית', icon: House, exact: true },
  { to: '/stories', label: 'סיפורי האותיות', icon: BookOpen, exact: false },
  { to: '/games', label: 'משחקים', icon: Gamepad2, exact: false },
  { to: '/grammar', label: 'דקדוק', icon: GraduationCap, exact: false },
  { to: '/lessons', label: 'שיעורים', icon: MessagesSquare, exact: false },
] as const;

export function MainNav() {
  return (
    <nav aria-label="ניווט ראשי" className="main-nav">
      {ITEMS.map(({ to, label, icon: Icon, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact, includeSearch: false }}
          className="nav-item"
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
