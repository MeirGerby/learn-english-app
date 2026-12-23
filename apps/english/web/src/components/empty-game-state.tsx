import { useGameFilter } from '../context/game-filter-context';
import { Link } from '@tanstack/react-router';
import { Button } from '@learn-english/ui/components/ui/button';
import { Inbox } from 'lucide-react';

export function EmptyGameState() {
  const { filter, setFilter } = useGameFilter();
  if (filter !== 'all')
    return (
      <section className="flight-card p-6 text-center" aria-live="polite">
        <h2 className="font-bold mb-1">אין מילים מתאימות למשחק בסינון הזה</h2>
        <p className="text-muted-foreground text-sm mb-4">
          אפשר לשנות סימונים ב״כל המילים״ או לבחור קטגוריה אחרת.
        </p>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => setFilter('all')}
        >
          תרגול כל המילים
        </Button>
      </section>
    );
  return (
    <section className="text-center py-16 px-4 flight-card">
      <Inbox className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
      <h2 className="font-black text-lg mb-1">אין מספיק מילים בקטגוריה הזו</h2>
      <p className="text-muted-foreground text-xs mb-6">
        נסו לבחור קטגוריה אחרת מהרשימה למעלה.
      </p>
      <Link to="/games">
        <Button variant="outline" className="h-11">
          חזרה למשחקים
        </Button>
      </Link>
    </section>
  );
}
