import { Button } from '@learn-english/ui/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { AddCourseItemForm } from '../../../components/add-course-item-form';
import { UploadMaterialForm } from '../../../components/upload-material-form';
import { deleteCourseItem } from '../../../lib/course-content';
import {
  deleteMaterial,
  formatFileSize,
  getMaterialFileUrl,
} from '../../../lib/materials';
import { useTRPC } from '../../../lib/trpc';
import { LoadState } from './load-state';

async function confirmAndDelete(
  name: string,
  remove: () => Promise<void>,
  after: () => void,
) {
  if (!window.confirm(`למחוק את "${name}"? לא ניתן לבטל פעולה זו.`)) return;

  try {
    await remove();
    after();
  } catch {
    alert('המחיקה נכשלה. נסו שוב.');
  }
}

// The course and the downloads in one place. Their own pages keep the same
// forms.
export function ContentTab() {
  const trpc = useTRPC();
  const course = useQuery(trpc.courseContent.list.queryOptions());
  const materials = useQuery(trpc.materials.list.queryOptions());

  return (
    <div className="grid items-start gap-x-4 md:grid-cols-2">
      <section aria-label="סרטונים ותמונות">
        <AddCourseItemForm onSuccess={() => void course.refetch()} />
        {!course.data ? (
          <LoadState
            failed={course.isError}
            onRetry={() => void course.refetch()}
          />
        ) : (
          <ContentList
            empty="עדיין אין תוכן בקורס."
            items={course.data.map((item) => ({
              id: item.id,
              name: item.caption || item.url,
              meta: item.type === 'video' ? '🎬 סרטון' : '🖼️ תמונה',
              href: item.url,
              onDelete: () =>
                void confirmAndDelete(
                  item.caption || 'הפריט',
                  () => deleteCourseItem(item.id),
                  () => void course.refetch(),
                ),
            }))}
          />
        )}
      </section>

      <section aria-label="חומרים להורדה">
        <UploadMaterialForm onSuccess={() => void materials.refetch()} />
        {!materials.data ? (
          <LoadState
            failed={materials.isError}
            onRetry={() => void materials.refetch()}
          />
        ) : (
          <ContentList
            empty="עדיין אין חומרים."
            items={materials.data.map((item) => ({
              id: item.id,
              name: item.caption || item.filename,
              meta: `📄 PDF · ${formatFileSize(item.fileSize)}`,
              href: getMaterialFileUrl(item.id),
              onDelete: () =>
                void confirmAndDelete(
                  item.filename,
                  () => deleteMaterial(item.id),
                  () => void materials.refetch(),
                ),
            }))}
          />
        )}
      </section>
    </div>
  );
}

function ContentList({
  items,
  empty,
}: {
  items: {
    id: string;
    name: string;
    meta: string;
    href: string;
    onDelete: () => void;
  }[];
  empty: string;
}) {
  if (items.length === 0) {
    return (
      <p className="mb-8 text-center text-sm text-muted-foreground">{empty}</p>
    );
  }

  return (
    <ul className="mb-8 flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="flight-card flex items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <a
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-sm font-bold underline-offset-4 hover:underline"
            >
              <bdi>{item.name}</bdi>
            </a>
            <p className="text-xs text-muted-foreground">{item.meta}</p>
          </div>
          <Button
            variant="outline"
            className="h-11 shrink-0"
            aria-label={`מחיקת ${item.name}`}
            onClick={item.onDelete}
          >
            מחיקה
          </Button>
        </li>
      ))}
    </ul>
  );
}
