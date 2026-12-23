import { Link } from '@tanstack/react-router';
import { LogOut, Settings, UserRound, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { Logo } from './logo';
import { MainNav } from './main-nav';
import { DisplaySettings } from './display-settings';

export function TopBar() {
  const { user, admin, signOut } = useAuth();
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link to="/" aria-label="HIGHTALK, דף הבית">
          <Logo />
        </Link>
        <MainNav />
        <div className="header-actions">
          <DisplaySettings />
          {user ? (
            <>
              {admin && (
                <Link to="/admin" aria-label="ניהול" title="ניהול">
                  <Settings />
                </Link>
              )}
              <Link to="/account" aria-label="חשבון" title={user.email}>
                <UserRound />
                <bdi className="account-mail">{user.email}</bdi>
              </Link>
              <button onClick={signOut} aria-label="התנתקות" title="התנתקות">
                <LogOut />
              </button>
            </>
          ) : (
            <>
              <Link to="/login">התחברות</Link>
              <Link className="register" to="/register">
                הרשמה
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function BackLink({
  backTo,
}: {
  backTo: { href: string; label: string };
}) {
  return (
    <Link
      to={backTo.href}
      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold hover:underline"
    >
      <ChevronRight size={17} />
      {backTo.label}
    </Link>
  );
}
