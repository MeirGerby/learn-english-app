import { Button } from '@learn-english/ui/components/ui/button';

// What a tab shows in place of data that is still loading or failed to load.
export function LoadState({
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry: () => void;
}) {
  if (!failed) {
    return <p className="py-6 text-center text-muted-foreground">טוען...</p>;
  }

  return (
    <div className="py-6 text-center">
      <p className="mb-3 text-destructive">הטעינה נכשלה.</p>
      <Button variant="outline" className="h-11" onClick={onRetry}>
        נסו שוב
      </Button>
    </div>
  );
}
