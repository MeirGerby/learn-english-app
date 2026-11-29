import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { StoriesPage } from '../features/stories/components/stories-page';

// `?letter=G`
const StoriesSearch = z.object({
  letter: z
    .string()
    .regex(/^[A-Z]$/)
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute('/stories')({
  validateSearch: StoriesSearch,
  component: StoriesPage,
});
