import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  GrammarEdit,
  GrammarVersion,
} from '@learn-english/english-contract';
import { useTRPC } from '../../../lib/trpc';
import { Back, Heading, useGrammar } from '../use-grammar';
const fields = [
  ['title', 'שם השיעור', 100],
  ['body', 'הסבר קצר', 4000],
  ['prompt', 'שאלה באנגלית', 400],
  ['answer', 'תשובה נכונה', 250],
  ['why', 'הסבר לתשובה', 600],
] as const;
export function Studio() {
  const t = useTRPC(),
    client = useQueryClient(),
    versions = useQuery(t.grammar.versions.queryOptions()),
    mutation = useMutation(t.grammar.edit.mutationOptions());
  const [sequence, bump] = useState(0);
  const [base, select] = useState<GrammarVersion>(),
    [msg, say] = useState(''),
    [dirty, change] = useState(false);
  async function save(action: GrammarEdit) {
    say('');
    try {
      await mutation.mutateAsync(action);
      await Promise.all([
        versions.refetch(),
        client.invalidateQueries({ queryKey: t.grammar.catalog.queryKey() }),
      ]);
      if (action.action !== 'archive') {
        select(undefined);
        change(false);
        bump((n) => n + 1);
      }
      say(
        action.action === 'archive'
          ? 'השיעור הועבר לארכיון'
          : action.action === 'draft'
            ? 'הטיוטה נשמרה'
            : 'השיעור פורסם',
      );
    } catch {
      say('השמירה נכשלה. בדקו אם קיימת גרסה חדשה יותר ונסו שוב.');
      void versions.refetch();
    }
  }
  return (
    <>
      <Back />
      <Heading
        title="סטודיו למורה"
        sub="טיוטות פרטיות. פרסום מציג את השיעור לתלמידים ושומר את הגרסה הקודמת בארכיון."
      />
      <div role="status">{msg}</div>
      <div className="dual">
        <form
          key={base?.id ?? sequence}
          className="card stack"
          onChange={() => change(true)}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              values = new FormData(form),
              get = (name: string) => (values.get(name) as string).trim();
            const publish =
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                'value',
              ) === 'publish';
            if (publish && !confirm('לפרסם את השיעור לכל התלמידים?')) return;
            void save({
              action: publish ? 'publish' : 'draft',
              base: base?.id,
              content: {
                title: get('title'),
                body: get('body'),
                prompt: get('prompt'),
                answer: get('answer'),
                why: get('why'),
              },
            });
          }}
        >
          <h2>{base ? 'עריכת גרסה' : 'יצירת שיעור'}</h2>
          {fields.map(([k, title, max]) => (
            <label key={k}>
              {title}
              <textarea
                required
                rows={k === 'body' ? 4 : 1}
                name={k}
                dir="auto"
                maxLength={max}
                defaultValue={base?.content[k]}
              />
            </label>
          ))}
          <div className="links">
            <button
              className="btn outline"
              value="draft"
              disabled={mutation.isPending}
            >
              שמירת טיוטה
            </button>
            <button
              className="btn"
              value="publish"
              disabled={mutation.isPending}
            >
              פרסום
            </button>
          </div>
        </form>
        <div className="stack">
          <h2>היסטוריית גרסאות</h2>
          {versions.isError
            ? 'שגיאה בטעינת הגרסאות'
            : versions.isPending
              ? 'טוען…'
              : versions.data.map((v, i, rows) => (
                  <div className="card stack break" key={v.id}>
                    <b>
                      {v.content.title} · גרסה {v.version}
                    </b>
                    <p>{v.content.body}</p>
                    <div className="links">
                      <span className="tag">
                        {
                          {
                            draft: 'טיוטה',
                            published: 'פורסם',
                            archived: 'בארכיון',
                          }[v.status]
                        }
                      </span>
                      {!rows.slice(0, i).some((r) => r.series === v.series) && (
                        <button
                          className="textlink"
                          onClick={() => {
                            if (
                              !dirty ||
                              confirm('לעזוב את השינויים שטרם נשמרו?')
                            ) {
                              select(v);
                              change(false);
                              window.scrollTo(0, 0);
                            }
                          }}
                        >
                          עריכה
                        </button>
                      )}
                      {v.status !== 'archived' && (
                        <button
                          className="textlink"
                          onClick={() => {
                            if (confirm('להעביר לארכיון?'))
                              void save({ action: 'archive', id: v.id });
                          }}
                        >
                          ארכוב
                        </button>
                      )}
                    </div>
                  </div>
                ))}
        </div>
      </div>
    </>
  );
}
export function Custom() {
  const { data, view, start, busy } = useGrammar(),
    c = data.custom.find((v) => v.id === view.split('/')[1]);
  if (!c)
    return (
      <>
        <Back />
        השיעור אינו זמין
      </>
    );
  return (
    <>
      <Back />
      <Heading title={c.title} sub={'שיעור מהסטודיו · גרסה ' + c.version} />
      <div className="card stack break">
        <p>{c.body}</p>
        <button
          className="btn"
          disabled={busy}
          onClick={() => start(c.title, [c.id])}
        >
          לתרגול
        </button>
      </div>
    </>
  );
}
