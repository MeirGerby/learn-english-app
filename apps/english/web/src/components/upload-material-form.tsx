import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Label } from '@learn-english/ui/components/ui/label';
import { useAsyncSubmit } from '../hooks/use-async-submit';
import { formatFileSize, uploadMaterial } from '../lib/materials';

const MAX_FILE_BYTES = 8 * 1024 * 1024;

export function UploadMaterialForm({ onSuccess }: { onSuccess: () => void }) {
  const [caption, setCaption] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadForm = useAsyncSubmit();

  const handleUpload = (e: FormEvent) => {
    e.preventDefault();

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      uploadForm.setError('בחרו קובץ PDF להעלאה.');
      return;
    }
    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      uploadForm.setError('ניתן להעלות קבצי PDF בלבד.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      uploadForm.setError(
        `הקובץ גדול מדי (מקסימום ${formatFileSize(MAX_FILE_BYTES)}).`,
      );
      return;
    }

    void uploadForm.execute(() => uploadMaterial(file, caption.trim()), {
      onSuccess: () => {
        setCaption('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        onSuccess();
      },
      onError: () => uploadForm.setError('העלאת הקובץ נכשלה. נסי שוב.'),
    });
  };

  return (
    <section className="bg-card border rounded-xl p-5 mb-8 shadow-sm">
      <h2 className="font-semibold mb-3">העלאת חומר חדש</h2>
      <form onSubmit={handleUpload} className="flex flex-col gap-3">
        <div>
          <Label
            htmlFor="material-file"
            className="text-muted-foreground text-sm"
          >
            קובץ PDF
          </Label>
          <Input
            id="material-file"
            type="file"
            accept="application/pdf,.pdf"
            ref={fileInputRef}
            className="mt-1 h-11 pt-1.5"
          />
        </div>
        <div>
          <Label
            htmlFor="material-caption"
            className="text-muted-foreground text-sm"
          >
            כיתוב (רשות)
          </Label>
          <Input
            id="material-caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="mt-1 h-11"
          />
        </div>
        <p aria-live="polite" className="text-destructive text-sm min-h-[18px]">
          {uploadForm.error}
        </p>
        <Button
          type="submit"
          className="self-start h-11"
          disabled={uploadForm.isSubmitting}
        >
          {uploadForm.isSubmitting ? 'מעלה...' : 'העלאה'}
        </Button>
      </form>
    </section>
  );
}
