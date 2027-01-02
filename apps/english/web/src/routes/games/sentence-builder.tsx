import { createFileRoute } from '@tanstack/react-router';
import { Arcade } from '../../features/arcade/arcade';
export const Route = createFileRoute('/games/sentence-builder')({
  component: () => <Arcade game="sentenceBuilder" />,
});
