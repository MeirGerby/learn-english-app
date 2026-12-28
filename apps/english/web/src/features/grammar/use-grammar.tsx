import {
  useEffect,
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  sentencePrompt,
  emptyGrammar,
  type GrammarAction,
  type GrammarFeedback,
  type GrammarRun,
} from '@learn-english/english-contract';
import { useAuth } from '../../context/auth-context';
import { useTRPC } from '../../lib/trpc';
const api = getRouteApi('/grammar');
export function useModel() {
  const { user, admin, unavailable, loading } = useAuth(),
    t = useTRPC(),
    client = useQueryClient(),
    nav = api.useNavigate(),
    view = api.useSearch().view || 'home';
  const go = (view: string) => nav({ search: { view } });
  const catalog = useQuery(
    t.grammar.catalog.queryOptions(undefined, {
      staleTime: 30000,
      refetchOnWindowFocus: 'always',
    }),
  );
  const opts = t.grammar.progress.queryOptions();
  const revision = useQuery(
    t.grammar.revision.queryOptions(undefined, {
      enabled: !!user,
      refetchInterval: 8000,
    }),
  );
  const snapshot = useQuery({
    ...opts,
    enabled: !!user,
    refetchOnWindowFocus: 'always' as const,
    refetchOnReconnect: 'always' as const,
  });
  const version = snapshot.data?.revision;
  const refresh = snapshot.refetch;
  useEffect(() => {
    if (
      user &&
      version != null &&
      revision.data != null &&
      revision.data > version
    )
      void refresh();
  }, [user, version, revision.data, refresh]);
  const update = useMutation(t.grammar.update.mutationOptions());
  const lock = useRef(false);
  const [error, setError] = useState('');
  const state = snapshot.data?.state ?? emptyGrammar();
  const data = catalog.data ?? { questions: [], lessons: [], custom: [] };
  const questions = new Map(data.questions.map((q) => [q.id, q]));
  const savedIds = [
    ...Object.keys(state.review),
    ...Object.values(state.active).flatMap((r) => r.ids),
  ];
  for (const id of savedIds) {
    const q = sentencePrompt(id);
    if (q) questions.set(id, q);
  }
  async function send(action: GrammarAction) {
    if (!user) {
      await nav({ to: '/login', search: { redirect: '/grammar' } });
      return;
    }
    if (lock.current) return;
    lock.current = true;
    setError('');
    try {
      const result = await update.mutateAsync(action);
      await client.cancelQueries({ queryKey: opts.queryKey });
      client.setQueryData(opts.queryKey, (old) =>
        old && old.revision > result.revision ? old : result,
      );
      return result.state;
    } catch {
      setError(
        'השינוי לא אושר בשרת. בדקו את החיבור ואת ההתקדמות העדכנית ונסו שוב.',
      );
      void snapshot.refetch();
      void catalog.refetch();
      return undefined;
    } finally {
      lock.current = false;
    }
  }
  async function start(title: string, ids: string[], lesson?: number) {
    const run = crypto.randomUUID();
    if (await send({ action: 'start', title, ids, lesson, run }))
      await go('quiz/' + (lesson ?? 'practice'));
  }
  async function answer(
    question: string,
    value: string,
    run?: GrammarRun,
  ): Promise<GrammarFeedback | undefined> {
    const next = await send({
      action: 'answer',
      question,
      value,
      session: run?.id,
      index: run?.answers.length,
      event: crypto.randomUUID(),
    });
    return next?.history[0];
  }
  const review = Object.keys(state.review).filter((k) => questions.has(k));
  const due = review.filter(
      (k) =>
        !state.review[k].step ||
        state.review[k].time <=
          Math.max(revision.dataUpdatedAt, snapshot.dataUpdatedAt),
    ),
    wrong = review.filter((k) => !state.review[k].step);
  const last = state.last ? state.active[state.last] : undefined;
  return {
    state,
    user,
    admin,
    view,
    go,
    start: (title: string, ids: string[], lesson?: number) => {
      void start(title, ids, lesson);
    },
    answer,
    send,
    questions,
    data,
    wrong,
    due,
    review,
    last,
    busy: update.isPending,
    error,
    loading: loading || catalog.isPending || (!!user && snapshot.isPending),
    failed: unavailable || !catalog.data || (!!user && !snapshot.data),
    sync: !user
      ? 'מצב אורח'
      : update.isPending
        ? 'שומר…'
        : snapshot.isError || revision.isError || error
          ? 'יש לבדוק חיבור'
          : 'נשמר בחשבון',
  };
}
export const GrammarContext = createContext<ReturnType<typeof useModel> | null>(
  null,
);
export function useGrammar() {
  const value = useContext(GrammarContext);
  if (!value) throw new Error('חסר הקשר למידה');
  return value;
}
export function To({
  to,
  children,
  cls = 'btn',
}: {
  to: string;
  children: ReactNode;
  cls?: string;
}) {
  return (
    <Link className={cls} to="/grammar" search={{ view: to }}>
      {children}
    </Link>
  );
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div className="between title">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {children}
    </div>
  );
}
export function Back({
  to = 'home',
  text = 'חזרה לראשי',
}: {
  to?: string;
  text?: string;
}) {
  return (
    <To to={to} cls="textlink back">
      → {text}
    </To>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="track">
      <i style={{ width: value + '%' }} />
    </div>
  );
}
export const colors = ['#e3edd1', '#fbe6bd', '#dcebe9', '#ebe1f5'];
export function shuffle<T>(list: T[]) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
