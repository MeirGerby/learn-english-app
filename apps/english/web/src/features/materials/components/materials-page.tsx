import { useQuery } from '@tanstack/react-query';
import { useTRPC } from '../../../lib/trpc';
import { useAuth } from '../../../context/auth-context';
import {
  deleteMaterial,
  formatFileSize,
  getMaterialFileUrl,
  type MaterialItem,
} from '../../../lib/materials';
import { UploadMaterialForm } from '../../../components/upload-material-form';
import { TopBar } from '../../../components/top-bar';
import { Button } from '@learn-english/ui/components/ui/button';
import { useDocumentTitle } from '../../../hooks/use-document-title';

export function MaterialsPage() {
  useDocumentTitle('חומרים');
  const trpc = useTRPC();
  const { admin } = useAuth();
  const content = useQuery(trpc.materials.list.queryOptions());
  const items = content.data ?? [];
  const contentLoading = content.isPending;
  const contentError = content.isError;
  const refetch = content.refetch;

  const handleDelete = async (item: MaterialItem) => {
    if (!window.confirm(`למחוק את "${item.filename}"? לא ניתן לבטל פעולה זו.`))
      return;
    try {
      await deleteMaterial(item.id);
      await refetch();
    } catch {
      alert('מחיקת הקובץ נכשלה. נסי שוב.');
    }
  };

  return (
    <div className="app mx-auto max-w-xl w-full px-4 py-6">
      <TopBar backTo={{ href: '/', label: '🏠 חזרה לדף הבית' }} />

      <header className="mb-6">
        <h1 className="text-2xl font-bold mb-1">📄 חומרים של הודיה</h1>
        <p className="text-muted-foreground text-sm">
          דפי עבודה וחומרי לימוד להורדה.
        </p>
      </header>

      {admin && <UploadMaterialForm onSuccess={() => void refetch()} />}

      {contentLoading ? (
        <p className="text-center text-muted-foreground py-12">
          טוען חומרים...
        </p>
      ) : contentError ? (
        <p className="text-center text-destructive py-12">
          אירעה שגיאה בטעינת החומרים. נסו לרענן את הדף.
        </p>
      ) : items.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">
          עדיין אין חומרים. חזרו לבדוק בקרוב!
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="bg-card border rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <a
                  href={getMaterialFileUrl(item.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-primary hover:underline block truncate"
                  dir="ltr"
                >
                  📄 {item.filename}
                </a>
                {item.caption && (
                  <p className="text-sm text-muted-foreground m-0 truncate">
                    {item.caption}
                  </p>
                )}
                <p className="text-xs text-muted-foreground m-0">
                  {formatFileSize(item.fileSize)}
                </p>
              </div>
              {admin && (
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => void handleDelete(item)}
                >
                  מחיקה
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
