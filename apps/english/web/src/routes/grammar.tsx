import { createFileRoute } from '@tanstack/react-router';
import { GrammarPage } from '../features/grammar/components/grammar-page';
export const Route = createFileRoute('/grammar')({
  validateSearch: (s: Record<string, unknown>): { view?: string } => ({
    view: typeof s.view === 'string' ? s.view : undefined,
  }),
  component: GrammarPage,
});
