import { createFileRoute } from '@tanstack/react-router';

import { GamesLayout } from '../../context/game-filter-context';
export const Route = createFileRoute('/games')({
  component: GamesLayout,
});
