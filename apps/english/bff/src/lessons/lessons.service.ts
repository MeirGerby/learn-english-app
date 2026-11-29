import { type Db, lessonProgress } from '@learn-english/db';
import {
  isLessonUnlocked,
  type LessonId,
} from '@learn-english/english-contract';
import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import type { ActivityService } from '../activity/activity.service.js';

export class LessonsService {
  private readonly db: Db;

  private readonly activityService: ActivityService;

  constructor({
    db,
    activityService,
  }: {
    db: Db;
    activityService: ActivityService;
  }) {
    this.db = db;
    this.activityService = activityService;
  }

  async getCompleted(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ lessonId: lessonProgress.lessonId })
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId));

    return rows.map((row) => row.lessonId);
  }

  // Finishing a lesson twice keeps the first date.
  async complete(
    userId: string,
    lessonId: LessonId,
    isAdmin: boolean,
  ): Promise<string[]> {
    const completed = await this.getCompleted(userId);

    if (!isLessonUnlocked(lessonId, completed, isAdmin)) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Finish the previous lesson first.',
      });
    }

    await this.db
      .insert(lessonProgress)
      .values({ userId, lessonId })
      .onConflictDoNothing();

    // Practicing a finished lesson again still counts as practice.
    await this.activityService.record(userId);

    return this.getCompleted(userId);
  }
}
