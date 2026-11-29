import {
  getBandLabel,
  type UserListItem,
} from '@learn-english/english-contract';

// A week without practice is when a student is worth a nudge.
export const QUIET_AFTER_DAYS = 7;

export type StudentStatus = 'active' | 'quiet' | 'undated' | 'new';

export const STATUS_LABELS: Record<StudentStatus, string> = {
  active: 'פעיל',
  quiet: 'לא פעיל',
  undated: 'תאריך לא ידוע',
  new: 'טרם תרגלו',
};

// Calendar days, so a session late last night reads as "yesterday".
export function daysSince(timestamp: number, now = Date.now()): number {
  const startOfDay = (value: number) => new Date(value).setHours(0, 0, 0, 0);

  return Math.round((startOfDay(now) - startOfDay(timestamp)) / 86_400_000);
}

export function getStatus(user: UserListItem): StudentStatus {
  if (user.lastActiveAt === undefined) {
    // An answer to a word from the bundled list is counted but not dated,
    // so answers without a date do not mean "never practiced".
    return user.totalCorrect + user.totalIncorrect > 0 ? 'undated' : 'new';
  }

  return daysSince(user.lastActiveAt) >= QUIET_AFTER_DAYS ? 'quiet' : 'active';
}

export function lastPracticeLabel(user: UserListItem): string {
  if (user.lastActiveAt === undefined) {
    return STATUS_LABELS[getStatus(user)];
  }

  const days = daysSince(user.lastActiveAt);
  if (days <= 0) return 'היום';
  if (days === 1) return 'אתמול';

  return `לפני ${days} ימים`;
}

export function bandLabel(user: UserListItem): string {
  return user.placementBand ? getBandLabel(user.placementBand) : 'לא נבחן';
}

export function needsAttention(user: UserListItem): boolean {
  const status = getStatus(user);

  return status === 'quiet' || status === 'new' || !user.placementBand;
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('he-IL');
}
