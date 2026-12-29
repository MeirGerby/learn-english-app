import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import { type Db, words, userStats, userWordProgress } from '@learn-english/db';
import { getCategoryKeys } from '@learn-english/english-contract';
import { ProgressService } from '../progress/progress.service.js';
import { UserStatsService } from './user-stats.service.js';

const [first, second] = getCategoryKeys();
const wordKey = { category: first, word: 'Book', translation: 'ספר' };

function fixture() {
  const dialect = new PgDialect();
  const score = vi.fn<(params: unknown[]) => void>();
  const write = vi.fn<(row: unknown) => void>();
  const committed: unknown[] = [];
  const db = {
    transaction: async (run: (tx: Db) => Promise<unknown>) => {
      const result = await run(db as unknown as Db);
      committed.push(result);
      return result;
    },
    select: () => ({
      from: (table: unknown) => ({
        where: (condition: SQL) => ({
          limit: () => {
            if (table === userStats)
              return [
                {
                  achievements: [],
                  roundsCompleted: {},
                  totalCorrect: 0,
                  totalIncorrect: 0,
                  bestStreak: 0,
                  totalScore: 0,
                },
              ];
            expect(table).toBe(words);
            const query = dialect.sqlToQuery(condition);
            // מריצים את תנאי החיפוש שהשירות יצר מול נתונים זמניים בזיכרון בלבד.
            const memory = new DatabaseSync(':memory:');
            try {
              const sql = `WITH words(id,category,word,translation,archived_at) AS
          (VALUES ('other', ?, 'book','ספר',null),('old',?,'book','ספר',1),('verb',?,'book','להזמין',null),('target',?,'book','ספר',null))
          SELECT id FROM words WHERE ${query.sql.replace(/\$\d+/g, '?')} LIMIT 1`;
              return memory
                .prepare(sql)
                .all(second, first, first, first, ...query.params.map(String));
            } finally {
              memory.close();
            }
          },
        }),
      }),
    }),
    update: (table: unknown) => ({
      set: (fields: { totalScore?: SQL }) => ({
        where: () => {
          expect(table).toBe(userStats);
          if (fields.totalScore)
            score(dialect.sqlToQuery(fields.totalScore).params);
        },
      }),
    }),
    insert: (table: unknown) => ({
      values: (row: unknown) => ({
        onConflictDoUpdate: () => {
          expect(table).toBe(userWordProgress);
          write(row);
        },
      }),
    }),
  } as unknown as Db;
  const service = new UserStatsService({
    db,
    progressService: new ProgressService({ db }),
  });
  return { service, score, write, committed };
}

describe('שמירת תשובה לפי מפתח מילה', () => {
  it('מאחדת בקשות זהות במקביל ובחזרה לאחר הצלחה', async () => {
    const { service, score, write, committed } = fixture();
    const input = {
      wordKey,
      correct: true,
      points: 10,
      attemptId: crypto.randomUUID(),
    };
    const send = () => service.recordAnswer('learner', input);
    await Promise.all([send(), send()]);
    await send();
    expect(score).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledTimes(1);
    expect(committed).toHaveLength(1);
    await service.recordAnswer('another', input);
    expect(committed).toHaveLength(2);
  });
  it('מאפשרת ניסיון חוזר לאחר כשל בכתיבת המילה', async () => {
    const { service, write, committed } = fixture();
    const input = { wordKey, correct: true, attemptId: crypto.randomUUID() };
    write.mockImplementationOnce(() => {
      throw new Error('כשל כתיבה');
    });
    await expect(service.recordAnswer('learner', input)).rejects.toThrow(
      'כשל כתיבה',
    );
    expect(committed).toHaveLength(0);
    await service.recordAnswer('learner', input);
    expect(committed).toHaveLength(1);
  });
  it('מעדכנת את המילה הפעילה לפי התרגום גם כשהאותיות שונות בגודלן', async () => {
    const { service, write } = fixture();
    await service.recordAnswer('learner', {
      wordKey,
      correct: true,
      points: 10,
    });
    expect(write).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        userId: 'learner',
        wordId: 'target',
        timesSeen: 1,
        timesCorrect: 1,
      }),
    );
  });
  it('מוסיפה לניקוד גם כשהמילה חסרה', async () => {
    const { service, score, write } = fixture();
    await service.recordAnswer('learner', {
      wordKey: { ...wordKey, word: 'missing' },
      correct: true,
      points: 10,
    });
    expect(score).toHaveBeenCalledExactlyOnceWith([10]);
    expect(write).not.toHaveBeenCalled();
  });
  it('מעדכנת רק את הקטגוריה שבה שיחקו', async () => {
    const { service, write } = fixture();
    await service.recordAnswer('learner', {
      wordKey: { ...wordKey, category: second },
      correct: false,
    });
    expect(write).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        wordId: 'other',
        timesSeen: 1,
        timesCorrect: 0,
      }),
    );
  });
});
