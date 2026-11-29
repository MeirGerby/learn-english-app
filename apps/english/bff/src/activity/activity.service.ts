import { activityDays, type Db } from '@learn-english/db';
import { and, eq, gte, sql } from 'drizzle-orm';

const TODAY_IN_ISRAEL = sql`(now() AT TIME ZONE 'Asia/Jerusalem')::date`;

export class ActivityService {
  private readonly db: Db;

  constructor({ db }: { db: Db }) {
    this.db = db;
  }

  // Marks that the user practiced just now.
  async record(userId: string): Promise<void> {
    await this.db
      .insert(activityDays)
      .values({ userId, day: TODAY_IN_ISRAEL })
      .onConflictDoUpdate({
        target: [activityDays.userId, activityDays.day],
        set: { lastAt: sql`now()` },
      });
  }

  // How many of the last `days` calendar days, today included, had practice.
  async countDays(userId: string, days: number): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(activityDays)
      .where(
        and(
          eq(activityDays.userId, userId),
          gte(activityDays.day, sql`${TODAY_IN_ISRAEL} - ${days - 1}::int`),
        ),
      );

    return row?.count ?? 0;
  }
}
