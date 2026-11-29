import { useState, type FormEvent } from 'react';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { trpcClient, getTRPCErrorCode } from '../../../lib/trpc';
import { useAuth } from '../../../context/auth-context';
import { TopBar } from '../../../components/top-bar';
import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Label } from '@learn-english/ui/components/ui/label';
import { PasswordInput } from '../../../components/password-input';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useAsyncSubmit } from '../../../hooks/use-async-submit';
import { LogIn, KeyRound, ArrowRight } from 'lucide-react';
import { Logo } from '../../../components/logo';

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'אימייל או סיסמה שגויים.',
  BAD_REQUEST: 'כתובת אימייל לא תקינה.',
};

const RESET_SENT_MESSAGE =
  'אם קיים חשבון עם אימייל זה, נשלח אליו קישור לאיפוס סיסמה.';

const routeApi = getRouteApi('/login');

export function LoginPage() {
  useDocumentTitle("התחברות | הודיה ג'רבי");
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  const loginForm = useAsyncSubmit();
  const resetForm = useAsyncSubmit();

  const navigate = useNavigate();
  const { signIn } = useAuth();
  const search = routeApi.useSearch();
  const from = search.redirect ?? '/';

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    void loginForm.execute(
      () => trpcClient.auth.login.mutate({ email, password }),
      {
        onSuccess: ({ token, user }) => {
          signIn(token, user);
          void navigate({ to: from, replace: true });
        },
        onError: (err) => {
          const code = getTRPCErrorCode(err);
          loginForm.setError(
            (code && ERROR_MESSAGES[code]) || 'אירעה שגיאה. נסו שוב.',
          );
        },
      },
    );
  };

  const handleResetSubmit = (e: FormEvent) => {
    e.preventDefault();
    void resetForm.execute(
      () => trpcClient.auth.requestPasswordReset.mutate({ email: resetEmail }),
      {
        onSuccess: () => resetForm.setMessage(RESET_SENT_MESSAGE),
        onError: () => resetForm.setError('אירעה שגיאה. נסו שוב.'),
      },
    );
  };

  const switchMode = (nextMode: 'login' | 'reset') => {
    setMode(nextMode);
    loginForm.clearStatus();
    resetForm.clearStatus();
  };

  return (
    <div className="font-sans pb-8">
      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-4 flex flex-col gap-6">
        <TopBar />

        <main className="max-w-md w-full mx-auto mt-2">
          {/* Dominant Form Header Logo */}
          <div className="flex flex-col items-center mb-8">
            <Link to="/" className="mb-5">
              <Logo className="h-16 sm:h-20 w-auto object-contain" />
            </Link>

            <h1 className="text-2xl font-black tracking-tight text-foreground">
              {mode === 'login' ? 'התחברות לחשבון' : 'איפוס סיסמה'}
            </h1>
            <p className="text-muted-foreground text-xs mt-1">
              {mode === 'login'
                ? 'הזינו את הפרטים שלכם כדי להתחבר'
                : 'הזינו אימייל ונישלח לכם קישור לאיפוס'}
            </p>
          </div>

          <div className="flight-card p-6 sm:p-8">
            {mode === 'reset' ? (
              <form
                onSubmit={handleResetSubmit}
                className="flex flex-col gap-4"
              >
                <div>
                  <Label
                    htmlFor="reset-email"
                    className="text-foreground text-xs font-medium mb-1.5 block"
                  >
                    דואר אלקטרוני
                  </Label>
                  <Input
                    id="reset-email"
                    type="email"
                    required
                    autoComplete="email"
                    dir="ltr"
                    className="h-11"
                    placeholder="name@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>

                {resetForm.error && (
                  <p
                    aria-live="polite"
                    className="text-destructive text-xs mt-0.5 font-medium"
                  >
                    {resetForm.error}
                  </p>
                )}
                {resetForm.message && (
                  <p
                    aria-live="polite"
                    className="text-teal-600 dark:text-teal-400 text-xs mt-0.5 font-medium"
                  >
                    {resetForm.message}
                  </p>
                )}

                <Button
                  type="submit"
                  className="mt-2 h-11"
                  disabled={resetForm.isSubmitting}
                >
                  <KeyRound className="w-4 h-4 me-2" />
                  {resetForm.isSubmitting
                    ? 'שולחים קישור...'
                    : 'שליחת קישור לאיפוס'}
                </Button>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mt-2 transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  חזרה להתחברות
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleLoginSubmit}
                className="flex flex-col gap-4"
              >
                <div>
                  <Label
                    htmlFor="login-email"
                    className="text-foreground text-xs font-medium mb-1.5 block"
                  >
                    דואר אלקטרוני
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    dir="ltr"
                    className="h-11"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label
                      htmlFor="login-password"
                      className="text-foreground text-xs font-medium"
                    >
                      סיסמה
                    </Label>
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs text-primary hover:underline"
                    >
                      שכחתי סיסמה
                    </button>
                  </div>
                  <PasswordInput
                    id="login-password"
                    required
                    autoComplete="current-password"
                    className="h-11"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {loginForm.error && (
                  <p
                    aria-live="polite"
                    className="text-destructive text-xs mt-0.5 font-medium"
                  >
                    {loginForm.error}
                  </p>
                )}

                <Button
                  type="submit"
                  className="mt-2 h-11"
                  disabled={loginForm.isSubmitting}
                >
                  <LogIn className="w-4 h-4 me-2" />
                  {loginForm.isSubmitting ? 'מתחברים...' : 'התחברות'}
                </Button>
              </form>
            )}
          </div>

          <p className="text-center mt-6 text-muted-foreground text-xs">
            אין לכם חשבון עדיין?{' '}
            <Link
              to="/register"
              search={search}
              className="text-primary font-bold hover:underline"
            >
              הרשמה למערכת
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}
