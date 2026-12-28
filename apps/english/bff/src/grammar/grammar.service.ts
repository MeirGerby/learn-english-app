import {
  type Db,
  grammarProgress,
  grammarAttempts,
  grammarContent,
} from '@learn-english/db';
import {
  parseForm,
  emptyGrammar,
  GrammarState,
  GrammarVersion,
  type GrammarAction,
  type GrammarEdit,
} from '@learn-english/english-contract';
import { and, eq, desc, or } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import {
  questions,
  studentQuestion,
  course,
  type Keyed,
} from './grammar-content.js';
import { applyAction, conflict } from './grammar-engine.js';
type Reader = Pick<Db, 'select'>;
async function published(db: Reader) {
  const rows = await db
    .select()
    .from(grammarContent)
    .where(eq(grammarContent.status, 'published'));
  return GrammarVersion.array().parse(rows);
}
function bankWith(custom: GrammarVersion[]) {
  const bank = new Map(questions);
  for (const { id, content: c } of custom)
    bank.set(id, {
      id,
      skill: c.title,
      text: c.prompt,
      accepted: [c.answer],
      why: c.why,
      options: [],
      type: 'input',
    } satisfies Keyed);
  return bank;
}
export class GrammarService {
  private readonly db: Db;
  constructor({ db }: { db: Db }) {
    this.db = db;
  }
  async catalog() {
    const custom = await published(this.db);
    return {
      lessons: course,
      questions: [...bankWith(custom).values()].map(studentQuestion),
      custom: custom.map(({ id, version, content }) => ({
        id,
        version,
        title: content.title,
        body: content.body,
      })),
    };
  }
  async revision(userId: string) {
    const [row] = await this.db
      .select({ revision: grammarProgress.revision })
      .from(grammarProgress)
      .where(eq(grammarProgress.userId, userId));
    return row?.revision ?? 0;
  }
  async progress(userId: string) {
    const [row] = await this.db
      .select()
      .from(grammarProgress)
      .where(eq(grammarProgress.userId, userId));
    return {
      revision: row?.revision ?? 0,
      state: row ? GrammarState.parse(row.state) : emptyGrammar(),
    };
  }
  update(userId: string, a: GrammarAction) {
    return this.db.transaction(async (tx) => {
      await tx
        .insert(grammarProgress)
        .values({ userId, state: emptyGrammar() })
        .onConflictDoNothing();
      const [row] = await tx
        .select()
        .from(grammarProgress)
        .where(eq(grammarProgress.userId, userId))
        .for('update');
      const state = GrammarState.parse(row.state);
      if (a.action === 'answer') {
        const [duplicate] = await tx
          .select({ id: grammarAttempts.eventId })
          .from(grammarAttempts)
          .where(
            and(
              eq(grammarAttempts.userId, userId),
              eq(grammarAttempts.eventId, a.event),
            ),
          );
        if (duplicate) return { state, revision: row.revision };
      }
      const custom =
        a.action === 'answer'
          ? !questions.has(a.question) && !parseForm(a.question)
          : a.action === 'start' &&
            a.ids.some((id) => !questions.has(id) && !parseForm(id));
      const feedback = applyAction(
        state,
        a,
        custom ? bankWith(await published(tx)) : questions,
      );
      if (a.action === 'answer' && feedback)
        await tx.insert(grammarAttempts).values({
          userId,
          eventId: a.event,
          question: a.question,
          session: a.session,
          answer: a.value,
          correct: feedback.ok,
        });
      const revision = row.revision + 1;
      await tx
        .update(grammarProgress)
        .set({ revision, state })
        .where(eq(grammarProgress.userId, userId));
      return { revision, state };
    });
  }
  async versions(owner: string) {
    return GrammarVersion.array().parse(
      await this.db
        .select()
        .from(grammarContent)
        .where(
          or(
            eq(grammarContent.owner, owner),
            eq(grammarContent.status, 'published'),
          ),
        )
        .orderBy(desc(grammarContent.version)),
    );
  }
  edit(owner: string, a: GrammarEdit) {
    return this.db.transaction(async (tx) => {
      const base = a.action === 'archive' ? a.id : a.base;
      const [prior] = base
        ? await tx
            .select()
            .from(grammarContent)
            .where(eq(grammarContent.id, base))
            .for('update')
        : [];
      if (
        base &&
        (!prior || (prior.owner !== owner && prior.status !== 'published'))
      )
        throw conflict();
      if (a.action === 'archive') {
        if (!prior || prior.status === 'archived') throw conflict();
        await tx
          .update(grammarContent)
          .set({ status: 'archived' })
          .where(eq(grammarContent.id, a.id));
        return true;
      }
      const series = prior?.series ?? randomUUID();
      const [latest] = await tx
        .select()
        .from(grammarContent)
        .where(eq(grammarContent.series, series))
        .orderBy(desc(grammarContent.version))
        .limit(1);
      if (prior && latest?.id !== prior.id) throw conflict();
      const status = a.action === 'draft' ? 'draft' : 'published';
      if (status === 'published')
        await tx
          .update(grammarContent)
          .set({ status: 'archived' })
          .where(
            and(
              eq(grammarContent.series, series),
              eq(grammarContent.status, 'published'),
            ),
          );
      if (prior?.status === 'draft') {
        await tx
          .update(grammarContent)
          .set({ status, content: a.content })
          .where(eq(grammarContent.id, prior.id));
      } else
        await tx.insert(grammarContent).values({
          owner,
          series,
          version: (prior?.version ?? 0) + 1,
          status,
          content: a.content,
        });
      return true;
    });
  }
}
