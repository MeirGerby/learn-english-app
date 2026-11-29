import { usePlacement } from '../context/placement-context';

// The signed-in student's saved totals. Nothing to show without an account.
export function StatChips() {
  const { stats } = usePlacement();
  if (!stats) return null;

  return (
    <ul className="flex justify-center gap-2 text-sm font-bold">
      <li className="flight-card rounded-full px-3.5 py-2">
        <span aria-hidden="true">🔥 </span>שיא רצף: {stats.bestStreak}
      </li>
      <li className="flight-card rounded-full px-3.5 py-2">
        <span aria-hidden="true">⭐ </span>ניקוד: {stats.totalScore}
      </li>
    </ul>
  );
}
