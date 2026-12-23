import { createFileRoute } from '@tanstack/react-router';
import { requirePlacement } from '../../lib/guards';

import { GamesLayout } from '../../context/game-filter-context';
export const Route = createFileRoute('/games')({
  beforeLoad: requirePlacement,
  component: GamesLayout,
});
