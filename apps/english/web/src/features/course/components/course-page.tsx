import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '../../../lib/trpc';
import { useAuth } from '../../../context/auth-context';
import {
  deleteCourseItem,
  getYouTubeEmbedUrl,
  type CourseContentItem,
} from '../../../lib/course-content';
import { AddCourseItemForm } from '../../../components/add-course-item-form';
import { TopBar } from '../../../components/top-bar';
import { Button } from '@learn-english/ui/components/ui/button';
import { useDocumentTitle } from '../../../hooks/use-document-title';

export function CoursePage() {
  useDocumentTitle('קורס');
  const trpc = useTRPC();
  const { admin } = useAuth();
  const content = useQuery(trpc.courseContent.list.queryOptions());
  const items = content.data ?? [];
  const contentLoading = content.isPending;
  const contentError = content.isError;
  const refetch = content.refetch;
  const [brokenIds, setBrokenIds] = useState<Set<string>>(new Set());

  const markBroken = (id: string) => {
    setBrokenIds((prev) => new Set(prev).add(id));
  };

  const handleDelete = async (item: CourseContentItem) => {
    if (
      !window.confirm(
        `למחוק את "${item.caption || 'הפריט'}"? לא ניתן לבטל פעולה זו.`,
      )
    )
      return;
    try {
      await deleteCourseItem(item.id);
      await refetch();
    } catch {
      alert('מחיקת הפריט נכשלה. נסי שוב.');
    }
  };

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <TopBar backTo={{ href: '/', label: '🏠 חזרה לדף הבית' }} />

      <header className="mb-6">
        <h1 className="text-2xl font-bold mb-1">🎓 הקורס של הודיה</h1>
        <p className="text-muted-foreground text-sm">
          סרטונים ותמונות מהקורס יופיעו כאן.
        </p>
      </header>

      {admin && <AddCourseItemForm onSuccess={() => void refetch()} />}

      {contentLoading ? (
        <p className="text-center text-muted-foreground py-12">טוען תוכן...</p>
      ) : contentError ? (
        <p className="text-center text-destructive py-12">
          אירעה שגיאה בטעינת התוכן. נסו לרענן את הדף.
        </p>
      ) : items.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">
          עדיין אין תוכן בקורס. חזרו לבדוק בקרוב!
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {items.map((item) => (
            <CourseItemCard
              key={item.id}
              item={item}
              isAdmin={Boolean(admin)}
              isBroken={brokenIds.has(item.id)}
              onBroken={() => markBroken(item.id)}
              onDelete={() => void handleDelete(item)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CourseItemCard({
  item,
  isAdmin,
  isBroken,
  onBroken,
  onDelete,
}: {
  item: CourseContentItem;
  isAdmin: boolean;
  isBroken: boolean;
  onBroken: () => void;
  onDelete: () => void;
}) {
  const embedUrl = item.type === 'video' ? getYouTubeEmbedUrl(item.url) : null;

  return (
    <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
      {item.type === 'image' ? (
        isBroken ? (
          <p className="text-center text-muted-foreground text-sm py-12">
            ⚠️ לא ניתן לטעון את התמונה
          </p>
        ) : (
          <img
            src={item.url}
            alt={item.caption || ''}
            className="w-full h-auto"
            onError={onBroken}
          />
        )
      ) : embedUrl ? (
        <div className="aspect-video">
          <iframe
            src={embedUrl}
            title={item.caption || 'סרטון קורס'}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : isBroken ? (
        <p className="text-center text-muted-foreground text-sm py-12">
          ⚠️ לא ניתן לטעון את הסרטון
        </p>
      ) : (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video
          src={item.url}
          controls
          className="w-full h-auto"
          onError={onBroken}
        />
      )}
      <div className="p-3 flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground m-0">{item.caption}</p>
        {isAdmin && (
          <Button variant="outline" size="sm" onClick={onDelete}>
            מחיקה
          </Button>
        )}
      </div>
    </div>
  );
}
