import type {
  Band,
  RecordAnswerInput,
  RecordGameCompletedInput,
} from '@learn-english/english-contract';
import { showAchievementToasts } from '../components/achievement-toast';
import { getAuthToken } from './auth-token';
import { trpcClient } from './trpc';
import { resolveWordRef, type WordEntryWithId } from './words';

// These writes are fire-and-forget: a game never awaits them, so a slow or
// כשל בשמירה אינו חוסם את המשחק. ללא התחברות הניקוד מוצג בסבב הנוכחי בלבד.

// גם אחרי סגירת המשחק ייתכנו כמה שמירות במקביל.
let writes = 0;
function beginWrite() {
  writes++;
  if (typeof document !== 'undefined')
    document.documentElement.setAttribute('data-hold-update', '');
}
function endWrite() {
  if (--writes === 0 && typeof document !== 'undefined')
    document.documentElement.removeAttribute('data-hold-update');
}

export async function recordAnswer({
  word,
  ...input
}: RecordAnswerInput & { word?: WordEntryWithId }): Promise<void> {
  if (!getAuthToken()) return;

  const resolved = input.wordId ? {} : resolveWordRef(word);
  const payload: RecordAnswerInput = {
    ...input,
    ...resolved,
    attemptId: input.attemptId ?? crypto.randomUUID(),
  };

  beginWrite();
  try {
    const { newlyUnlocked } =
      await trpcClient.userStats.recordAnswer.mutate(payload);

    showAchievementToasts(newlyUnlocked);
  } catch (error) {
    console.warn('recordAnswer failed.', error);
  } finally {
    endWrite();
  }
}

export async function recordGameCompleted(
  gameKey: RecordGameCompletedInput['gameKey'],
  session?: Omit<RecordGameCompletedInput, 'gameKey'>,
): Promise<void> {
  if (!getAuthToken()) return;

  beginWrite();
  try {
    const { newlyUnlocked } =
      await trpcClient.userStats.recordGameCompleted.mutate({
        gameKey,
        ...session,
      });

    showAchievementToasts(newlyUnlocked);
  } catch (error) {
    console.warn('recordGameCompleted failed.', error);
  } finally {
    endWrite();
  }
}

export async function savePlacementResult(
  band: Band,
  score: number,
  totalQuestions: number,
): Promise<void> {
  if (!getAuthToken()) return;

  beginWrite();
  try {
    await trpcClient.userStats.savePlacementResult.mutate({
      band,
      score,
      totalQuestions,
    });
  } catch (error) {
    console.warn('savePlacementResult failed.', error);
  } finally {
    endWrite();
  }
}
