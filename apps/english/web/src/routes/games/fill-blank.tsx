import { createFileRoute } from '@tanstack/react-router';
import { Arcade } from '../../features/arcade/arcade';
export const Route = createFileRoute('/games/fill-blank')({
  component: () => <Arcade game="fillBlank" />,
});
