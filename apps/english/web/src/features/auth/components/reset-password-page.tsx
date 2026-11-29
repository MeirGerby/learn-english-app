import { useState, type FormEvent } from 'react';
import { getRouteApi, Link } from '@tanstack/react-router';
import {
  Eye,
  EyeOff,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { trpcClient, getTRPCErrorCode } from '../../../lib/trpc';
import { TopBar } from '../../../components/top-bar';
import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Label } from '@learn-english/ui/components/ui/label';
import { useDocumentTitle } from '../../../hooks/use-document-title';
import { Logo } from '../../../components/logo';

const MIN_PASSWORD_LENGTH = 8;

const ERROR_MESSAGES: Record<string, string> = {
  BAD_REQUEST: 'קישור האיפוס אינו תקין או שפג תוקפו. בקשו קישור חדש.',
};

const routeApi = getRouteApi('/reset-password');

export function ResetPasswordPage() {
  useDocumentTitle("איפוס סיסמה | הודיה ג'רבי");
  const token = routeApi.useSearch().token ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    if (newPassword !== confirm) {
      setError('הסיסמאות אינן תואמות.');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`הסיסמה חייבת להכיל לפחות ${MIN_PASSWORD_LENGTH} תווים.`);
      return;
    }

    setIsSubmitting(true);
    try {
      await trpcClient.auth.resetPassword.mutate({ token, newPassword });
      setDone(true);
    } catch (err) {
      const code = getTRPCErrorCode(err);
      setError((code && ERROR_MESSAGES[code]) || 'אירעה שגיאה. נסו שוב.');
    } finally {
      setIsSubmitting(false);
    }
  }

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
              איפוס סיסמה
            </h1>
          </div>

          {!token ? (
            <div className="flight-card p-8 text-center">
              <AlertTriangle className="w-12 h-12 text-amber-500 dark:text-amber-400 mx-auto mb-3" />
              <h2 className="font-bold text-lg text-foreground mb-2">
                קישור לא תקין
              </h2>
              <p className="text-muted-foreground text-xs mb-6">
                הקישור לאיפוס הסיסמה חסר או שגוי. בקשו קישור חדש מדף ההתחברות.
              </p>
              <Link to="/login">
                <Button variant="secondary" className="h-11">
                  חזרה להתחברות
                </Button>
              </Link>
            </div>
          ) : done ? (
            <div className="flight-card p-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-teal-500 dark:text-teal-400 mx-auto mb-3" />
              <h2 className="font-bold text-lg text-foreground mb-2">
                הסיסמה עודכנה בהצלחה! 🎉
              </h2>
              <p className="text-muted-foreground text-xs mb-6">
                אפשר להתחבר עכשיו עם הסיסמה החדשה.
              </p>
              <Link to="/login">
                <Button className="w-full h-11">להתחברות</Button>
              </Link>
            </div>
          ) : (
            <div className="flight-card p-6 sm:p-8">
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="flex flex-col gap-4"
              >
                <div>
                  <Label
                    htmlFor="reset-new-password"
                    className="text-foreground text-xs font-medium mb-1.5 block"
                  >
                    סיסמה חדשה
                  </Label>
                  <div className="relative" dir="ltr">
                    <Input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={MIN_PASSWORD_LENGTH}
                      autoComplete="new-password"
                      className="h-11"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'הסתר סיסמה' : 'הצג סיסמה'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 -translate-y-1/2 end-2 min-w-8 min-h-8 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <Label
                    htmlFor="reset-confirm-password"
                    className="text-foreground text-xs font-medium mb-1.5 block"
                  >
                    אימות סיסמה
                  </Label>
                  <Input
                    id="reset-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    dir="ltr"
                    className="h-11"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>

                {error && (
                  <p
                    aria-live="polite"
                    className="text-destructive text-xs mt-0.5 font-medium"
                  >
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  className="mt-2 h-11"
                  disabled={isSubmitting}
                >
                  <KeyRound className="w-4 h-4 me-2" />
                  {isSubmitting ? 'מעדכנים...' : 'עדכון סיסמה'}
                </Button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
