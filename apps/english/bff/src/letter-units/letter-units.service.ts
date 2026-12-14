import { letterUnits, lessonProgress, type Db } from '@learn-english/db';
import type {
  LetterUnitInput,
  LetterUnitOutput,
} from '@learn-english/english-contract';
import { and, desc, eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

type LetterUnitRow = typeof letterUnits.$inferSelect;

function toOutput(row: LetterUnitRow): LetterUnitOutput {
  return {
    id: row.id,
    letter: row.letter,
    title: row.title,
    story: row.story,
    word: row.word,
    translation: row.translation,
    practicePrompt: row.practicePrompt,
    imageUrl: row.imageUrl ?? undefined,
    audioUrl: row.audioUrl ?? undefined,
    published: row.published,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

export class LetterUnitsService {
  private readonly db: Db;

  constructor({ db }: { db: Db }) {
    this.db = db;
  }

  async listPublished(): Promise<LetterUnitOutput[]> {
    const rows = await this.db
      .select()
      .from(letterUnits)
      .where(eq(letterUnits.published, true))
      .orderBy(letterUnits.letter);

    return rows.map(toOutput);
  }

  async listForAdmin(): Promise<LetterUnitOutput[]> {
    const rows = await this.db
      .select()
      .from(letterUnits)
      .orderBy(desc(letterUnits.updatedAt));

    return rows.map(toOutput);
  }

  async save(input: LetterUnitInput): Promise<LetterUnitOutput> {
    const [row] = await this.db
      .insert(letterUnits)
      .values({ ...input, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: letterUnits.letter,
        set: { ...input, updatedAt: new Date() },
      })
      .returning();

    if (!row) throw new Error('The letter unit save returned no row');
    return toOutput(row);
  }

  async getCompleted(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ lessonId: lessonProgress.lessonId })
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId));

    return rows.map((row) => row.lessonId);
  }


  async submitPractice(
    userId: string,
    letter: string,
    answer: string,
  ): Promise<{ isCorrect: boolean; completed: string[] }> {
    const [unit] = await this.db
      .select({ word: letterUnits.word })
      .from(letterUnits)
      .where(
        and(eq(letterUnits.letter, letter), eq(letterUnits.published, true)),
      );

    if (!unit) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Published letter unit not found',
      });
    }

    const normalize = (value: string) =>
      value.trim().replace(/\\s+/g, ' ').toLocaleLowerCase('en-US');
    const isCorrect = normalize(answer) === normalize(unit.word);

    if (isCorrect) {
      await this.db
        .insert(lessonProgress)
        .values({ userId, lessonId: `letter-unit:${letter}` })
        .onConflictDoNothing();
    }

    return { isCorrect, completed: await this.getCompleted(userId) };
  }

  async complete(userId: string, letter: string): Promise<string[]> {
    const [unit] = await this.db
      .select({ id: letterUnits.id })
      .from(letterUnits)
      .where(
        and(eq(letterUnits.letter, letter), eq(letterUnits.published, true)),
      );

    if (!unit) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Published letter unit not found',
      });
    }

    await this.db
      .insert(lessonProgress)
      .values({ userId, lessonId: `letter-unit:${letter}` })
      .onConflictDoNothing();

    return this.getCompleted(userId);
  }
}
