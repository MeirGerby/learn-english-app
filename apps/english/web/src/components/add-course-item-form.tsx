import { useState, type FormEvent } from 'react';
import { Button } from '@learn-english/ui/components/ui/button';
import { Input } from '@learn-english/ui/components/ui/input';
import { Label } from '@learn-english/ui/components/ui/label';
import { useAsyncSubmit } from '../hooks/use-async-submit';
import { addCourseItem } from '../lib/course-content';

export function AddCourseItemForm({ onSuccess }: { onSuccess: () => void }) {
  const [type, setType] = useState<'video' | 'image'>('video');
  const [url, setUrl] = useState('');
  const [caption, setCaption] = useState('');
  const submitForm = useAsyncSubmit();

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    void submitForm.execute(
      () => addCourseItem({ type, url: url.trim(), caption: caption.trim() }),
      {
        onSuccess: () => {
          setUrl('');
          setCaption('');
          onSuccess();
        },
        onError: () => alert('הוספת התוכן נכשלה. נסי שוב.'),
      },
    );
  };

  return (
    <section className="bg-card border rounded-xl p-5 mb-8 shadow-sm">
      <h2 className="font-semibold mb-3">הוספת תוכן</h2>
      <form onSubmit={handleAdd} className="flex flex-col gap-3">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={type === 'video' ? 'default' : 'outline'}
            className="flex-1 h-11"
            onClick={() => setType('video')}
          >
            🎬 סרטון
          </Button>
          <Button
            type="button"
            variant={type === 'image' ? 'default' : 'outline'}
            className="flex-1 h-11"
            onClick={() => setType('image')}
          >
            🖼️ תמונה
          </Button>
        </div>
        <div>
          <Label htmlFor="course-url" className="text-muted-foreground text-sm">
            {type === 'video'
              ? 'קישור לסרטון (YouTube או קישור ישיר ל-mp4)'
              : 'קישור לתמונה'}
          </Label>
          <Input
            id="course-url"
            dir="ltr"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="mt-1 h-11"
          />
        </div>
        <div>
          <Label
            htmlFor="course-caption"
            className="text-muted-foreground text-sm"
          >
            כיתוב (רשות)
          </Label>
          <Input
            id="course-caption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="mt-1 h-11"
          />
        </div>
        <Button
          type="submit"
          className="self-start h-11"
          disabled={submitForm.isSubmitting}
        >
          {submitForm.isSubmitting ? 'מוסיפה...' : 'הוספה'}
        </Button>
      </form>
    </section>
  );
}
