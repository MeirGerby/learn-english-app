import type { Achievement } from './types.js';

// Achievements are computed from cumulative UserStats fields. Add new
// ones here; both the API (authoritative check on every stats write) and
// the web app (icon/name/description/progress lookup for display) share
// this one source of truth.
export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_correct',
    icon: '🌱',
    nameHe: 'צעד ראשון',
    descHe: 'ענית נכון בפעם הראשונה',
    check: (s) => s.totalCorrect >= 1,
  },
  {
    id: 'correct_50',
    icon: '📚',
    nameHe: '50 תשובות נכונות',
    descHe: 'צברת 50 תשובות נכונות בסך הכל',
    check: (s) => s.totalCorrect >= 50,
    progress: (s) => ({ current: s.totalCorrect ?? 0, target: 50 }),
  },
  {
    id: 'correct_200',
    icon: '🏆',
    nameHe: '200 תשובות נכונות',
    descHe: 'צברת 200 תשובות נכונות בסך הכל',
    check: (s) => s.totalCorrect >= 200,
    progress: (s) => ({ current: s.totalCorrect ?? 0, target: 200 }),
  },
  {
    id: 'streak_10',
    icon: '🔥',
    nameHe: 'רצף של 10',
    descHe: 'השגת רצף של 10 תשובות נכונות ברצף',
    check: (s) => (s.bestStreak || 0) >= 10,
    progress: (s) => ({ current: s.bestStreak ?? 0, target: 10 }),
  },
  {
    id: 'score_500',
    icon: '⭐',
    nameHe: '500 נקודות',
    descHe: 'צברת 500 נקודות בסך הכל',
    check: (s) => (s.totalScore || 0) >= 500,
    progress: (s) => ({ current: s.totalScore ?? 0, target: 500 }),
  },
  {
    id: 'beginner_explorer',
    icon: '🏅',
    nameHe: 'חוקר/ת מתחיל/ת',
    descHe: 'השלמת את כל משחקי שלב 1',
    check: (s) =>
      [
        s.roundsCompleted?.memory,
        s.roundsCompleted?.customs,
        s.roundsCompleted?.rescue,
      ].every(Boolean),
    progress: (s) => ({
      current: [
        s.roundsCompleted?.memory,
        s.roundsCompleted?.customs,
        s.roundsCompleted?.rescue,
      ].filter(Boolean).length,
      target: 3,
    }),
  },
  {
    id: 'advanced_explorer',
    icon: '🏅',
    nameHe: 'חוקר/ת מתקדם/ת',
    descHe: 'השלמת את כל משחקי שלב 3',
    check: (s) =>
      [
        s.roundsCompleted?.echo,
        s.roundsCompleted?.vault,
        s.roundsCompleted?.clues,
      ].every(Boolean),
    progress: (s) => ({
      current: [
        s.roundsCompleted?.echo,
        s.roundsCompleted?.vault,
        s.roundsCompleted?.clues,
      ].filter(Boolean).length,
      target: 3,
    }),
  },
  {
    id: 'intermediate_explorer',
    icon: '🏅',
    nameHe: 'חוקר/ת בינוני/ת',
    descHe: 'השלמת את כל משחקי שלב 2',
    check: (s) =>
      [
        s.roundsCompleted?.hunt,
        s.roundsCompleted?.radar,
        s.roundsCompleted?.auction,
        s.roundsCompleted?.ladder,
      ].every(Boolean),
    progress: (s) => ({
      current: [
        s.roundsCompleted?.hunt,
        s.roundsCompleted?.radar,
        s.roundsCompleted?.auction,
        s.roundsCompleted?.ladder,
      ].filter(Boolean).length,
      target: 4,
    }),
  },
];
