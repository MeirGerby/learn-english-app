import { useState, type FormEvent } from 'react';
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { trpcClient, getTRPCErrorCode } from '../../../lib/trpc';
import { useAuth } from '../../../context/auth-context';
import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Label } from '@learn-english/ui/components/ui/label';
import { PasswordInput } from '../../../components/password-input';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { useAsyncSubmit } from '../../../hooks/use-async-submit';
import { UserPlus } from 'lucide-react';

const ERROR_MESSAGES: Record<string, string> = {
  CONFLICT: 'כתובת האימייל כבר רשומה במערכת.',
  BAD_REQUEST:
    'בדקו שהשם הפרטי, שם המשפחה והאימייל תקינים וכי הסיסמה באורך 8 תווים לפחות.',
};

const MIN_PASSWORD_LENGTH = 8;

const routeApi = getRouteApi('/register');

export function RegisterPage() {
  useDocumentTitle("הרשמה | הודיה ג'רבי");
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const form = useAsyncSubmit();

  const navigate = useNavigate();
  const { signIn } = useAuth();
  const search = routeApi.useSearch();
  const from = search.redirect ?? '/';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    if (!trimmedFirstName || !trimmedLastName) {
      form.setError('יש למלא שם פרטי ושם משפחה.');
      return;
    }
    if (password !== confirm) {
      form.setError('הסיסמאות אינן תואמות.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      form.setError(`הסיסמה חייבת להכיל לפחות ${MIN_PASSWORD_LENGTH} תווים.`);
      return;
    }

    void form.execute(
      () =>
        trpcClient.auth.register.mutate({
          email,
          password,
          firstName: trimmedFirstName,
          lastName: trimmedLastName,
        }),
      {
        onSuccess: ({ token, user }) => {
          signIn(token, user);
          void navigate({ to: from, replace: true });
        },
        onError: (err) => {
          const code = getTRPCErrorCode(err);
          form.setError(
            (code && ERROR_MESSAGES[code]) || 'אירעה שגיאה. נסו שוב.',
          );
        },
      },
    );
  };

  return (
    <div className="font-sans pb-8">
      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-4 flex flex-col gap-6">
        <main className="max-w-md w-full mx-auto mt-2">
          <div className="flex flex-col items-center mb-8">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              יצירת חשבון חדש
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              הרשמו כדי להתחיל לתרגל ולעקוב אחר ההתקדמות
            </p>
          </div>

          <div className="flight-card p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label
                    htmlFor="reg-first-name"
                    className="text-foreground text-sm font-medium mb-1.5 block"
                  >
                    שם פרטי
                  </Label>
                  <Input
                    id="reg-first-name"
                    type="text"
                    required
                    autoComplete="given-name"
                    className="h-11"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>

                <div>
                  <Label
                    htmlFor="reg-last-name"
                    className="text-foreground text-sm font-medium mb-1.5 block"
                  >
                    שם משפחה
                  </Label>
                  <Input
                    id="reg-last-name"
                    type="text"
                    required
                    autoComplete="family-name"
                    className="h-11"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label
                  htmlFor="reg-email"
                  className="text-foreground text-sm font-medium mb-1.5 block"
                >
                  דואר אלקטרוני
                </Label>
                <Input
                  id="reg-email"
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
                <Label
                  htmlFor="reg-password"
                  className="text-foreground text-sm font-medium mb-1.5 block"
                >
                  סיסמה
                </Label>
                <PasswordInput
                  id="reg-password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  className="h-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div>
                <Label
                  htmlFor="reg-confirm"
                  className="text-foreground text-sm font-medium mb-1.5 block"
                >
                  אימות סיסמה
                </Label>
                <PasswordInput
                  id="reg-confirm"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  className="h-11"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>

              {form.error && (
                <p
                  aria-live="polite"
                  className="text-destructive text-sm mt-0.5 font-medium"
                >
                  {form.error}
                </p>
              )}

              <Button
                type="submit"
                className="mt-2 h-11"
                disabled={form.isSubmitting}
              >
                <UserPlus className="w-4 h-4 me-2" />
                {form.isSubmitting ? 'נרשמים...' : 'הרשמה'}
              </Button>
            </form>
          </div>

          <p className="text-center mt-6 text-muted-foreground text-sm">
            כבר יש לכם חשבון?{' '}
            <Link
              to="/login"
              search={search}
              className="text-primary font-bold hover:underline"
            >
              התחברות
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}
