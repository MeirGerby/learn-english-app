import { cn } from '@learn-english/ui/lib/utils';
import { Link, useLocation } from '@tanstack/react-router';
import { useAuth } from '../context/auth-context';
import { useTheme } from '../context/theme-context';

import {
  LogOut,
  Settings,
  Key,
  ArrowRight,
  UserPlus,
  LogIn,
  Sun,
  Moon,
} from 'lucide-react';
import { Logo } from './logo';

interface TopBarProps {
  backTo?: { href: string; label: string };
}

const ICON_BUTTON =
  'rounded-xl p-2.5 text-muted-foreground transition-colors hover:bg-card hover:text-foreground';
const AUTH_LINK =
  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold';

export function TopBar({ backTo }: TopBarProps) {
  const { user, admin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';
  const themeLabel = theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה';

  return (
    // No panel of its own: the bar sits straight on the sky.
    <header className="flex w-full items-center justify-between gap-2 py-1">
      {/* Brand / Navigation Anchor */}
      {backTo ? (
        <Link
          to={backTo.href}
          className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold underline-offset-4 hover:underline"
        >
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          <span>{backTo.label}</span>
        </Link>
      ) : (
        <Link to="/" className="group flex items-center gap-2">
          <Logo className="h-10 w-auto object-contain transition-transform group-hover:scale-105 sm:h-12" />
        </Link>
      )}

      {/* Action Navigation Bar */}
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          onClick={toggleTheme}
          title={themeLabel}
          aria-label={themeLabel}
          className={ICON_BUTTON}
        >
          {theme === 'dark' ? (
            <Sun className="size-4" />
          ) : (
            <Moon className="size-4" />
          )}
        </button>

        {user ? (
          <div className="flex items-center gap-1 sm:gap-2">
            <bdi
              dir="ltr"
              className="hidden rounded-full bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground sm:inline-block"
            >
              {user.email}
            </bdi>

            {admin && (
              <Link to="/admin" className={ICON_BUTTON} title="ניהול">
                <Settings className="size-4" />
              </Link>
            )}

            <Link to="/account" className={ICON_BUTTON} title="חשבון">
              <Key className="size-4" />
            </Link>

            <button
              onClick={signOut}
              className={cn(ICON_BUTTON, 'text-destructive')}
              title="התנתקות"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              to="/login"
              className={cn(AUTH_LINK, isLoginPage && 'bg-card')}
            >
              <LogIn className="size-3.5" />
              <span>התחברות</span>
            </Link>

            <Link
              to="/register"
              className={cn(
                AUTH_LINK,
                isLoginPage ? 'bg-card' : 'bg-sun text-sun-foreground',
              )}
            >
              <UserPlus className="size-3.5" />
              <span>הרשמה</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
