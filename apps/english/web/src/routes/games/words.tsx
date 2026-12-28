import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { WordPanel } from '../../components/word-list-dialog';
import { useGameFilter } from '../../context/game-filter-context';
import { useDocumentTitle } from '../../hooks/use-document-title';
export const Route = createFileRoute('/games/words')({ component: Words });
function Words() {
  useDocumentTitle('המילים שלי | HighTalk');
  const { setFilter, setCategory } = useGameFilter();
  const navigate = useNavigate();
  return (
    <main className="ht-words word-panel">
      <WordPanel
        category="mixed"
        standalone
        onPlay={(filter) => {
          setCategory('mixed');
          setFilter(filter);
          void navigate({ to: '/games' });
        }}
      />
    </main>
  );
}
