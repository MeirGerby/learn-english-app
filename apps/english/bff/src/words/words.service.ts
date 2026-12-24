import type { UpdateMarks } from '@learn-english/english-contract';
import type { z } from 'zod';
import { type Db, wordMarks, words } from '@learn-english/db';
import { and, eq, isNull, sql } from 'drizzle-orm';

export class WordsService {
  private readonly db: Db;

  constructor({ db }: { db: Db }) {
    this.db = db;
  }

  getMarks(userId: string) {
    return this.db
      .select({ category: wordMarks.category, marks: wordMarks.marks })
      .from(wordMarks)
      .where(eq(wordMarks.userId, userId));
  }

  async updateMarks(
    userId: string,
    { category, marks, initial }: z.infer<typeof UpdateMarks>,
  ) {
    // בייבוא ערך קיים גובר על העותק הישן, כולל הסרה מפורשת של סימון.
    const merged = initial
      ? sql`excluded.marks || ${wordMarks.marks}`
      : sql`${wordMarks.marks} || excluded.marks`;
    await this.db
      .insert(wordMarks)
      .values({ userId, category, marks })
      .onConflictDoUpdate({
        target: [wordMarks.userId, wordMarks.category],
        set: { marks: merged },
      });
  }

  // Archived words stay in the table for progress history, but leave games.
  listByCategory(category: string) {
    return this.db
      .select({
        id: words.id,
        category: words.category,
        slug: words.slug,
        word: words.word,
        translation: words.translation,
        example: words.example,
      })
      .from(words)
      .where(and(eq(words.category, category), isNull(words.archivedAt)));
  }
}
