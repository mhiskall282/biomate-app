// XP, daily streaks and badges (ported from the Android GamificationRepository; streaks use the
// learner's local calendar date, computed without shared mutable date formatters).

export interface GameState {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD local, '' if never
  quizzesCompleted: number;
  trialsSaved: number;
  badges: Record<string, number>; // badgeId -> unlockedAt
}

export const INITIAL_GAME_STATE: GameState = {
  totalXp: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: '',
  quizzesCompleted: 0,
  trialsSaved: 0,
  badges: {},
};

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
}

export const BADGES: readonly BadgeInfo[] = [
  { id: 'first_trial', title: 'First Experiment', description: 'Saved your first lab trial' },
  { id: 'perfect_score', title: 'Perfect Score', description: 'Scored 100% on a quiz' },
  { id: 'streak_7', title: 'Week Strong', description: 'Studied 7 days in a row' },
  { id: 'quiz_marathon', title: 'Quiz Marathon', description: 'Completed 10 quizzes' },
  { id: 'topic_master', title: 'Topic Master', description: 'Reached Secure mastery on 3 topics' },
];

export const XP = { labExplored: 5, labCompleted: 20, labAttempted: 5, trialSaved: 10 } as const;

export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function previousDayKey(date: Date): string {
  const d = new Date(date);
  d.setDate(d.getDate() - 1);
  return localDateKey(d);
}

export function unlock(state: GameState, id: string, now: number): { state: GameState; unlocked: boolean } {
  if (state.badges[id] !== undefined) return { state, unlocked: false };
  return { state: { ...state, badges: { ...state.badges, [id]: now } }, unlocked: true };
}

/** Advances or resets the streak for activity on `today`. Idempotent within a day. */
export function recordDailyActivity(state: GameState, today: Date): GameState {
  const key = localDateKey(today);
  if (state.lastActiveDate === key) return state;
  const currentStreak = state.lastActiveDate === previousDayKey(today) ? state.currentStreak + 1 : 1;
  let next: GameState = { ...state, currentStreak, longestStreak: Math.max(state.longestStreak, currentStreak), lastActiveDate: key };
  if (currentStreak >= 7) next = unlock(next, 'streak_7', today.getTime()).state;
  return next;
}

export function xpForQuiz(scorePercent: number): number {
  return Math.max(Math.floor(scorePercent / 5), 2);
}

export function applyQuizCompletion(state: GameState, scorePercent: number, secureTopics: number, now: number): GameState {
  let next: GameState = { ...state, totalXp: state.totalXp + xpForQuiz(scorePercent), quizzesCompleted: state.quizzesCompleted + 1 };
  if (scorePercent >= 100) next = unlock(next, 'perfect_score', now).state;
  if (next.quizzesCompleted >= 10) next = unlock(next, 'quiz_marathon', now).state;
  if (secureTopics >= 3) next = unlock(next, 'topic_master', now).state;
  return next;
}

export function applyTrialSaved(state: GameState, now: number): GameState {
  const next = { ...state, totalXp: state.totalXp + XP.trialSaved, trialsSaved: state.trialsSaved + 1 };
  return unlock(next, 'first_trial', now).state;
}

export function newlyUnlocked(before: GameState, after: GameState): BadgeInfo[] {
  return BADGES.filter((b) => before.badges[b.id] === undefined && after.badges[b.id] !== undefined);
}

/** ISO-8601 week number, so the weekly challenge rotates the same way in every locale. */
export function isoWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

const CHALLENGE_TOPICS = ['cell-transport', 'photosynthesis', 'dna-replication', 'freshwater', 'dna', 'excretory', 'cardiovascular'];

export function weeklyChallengeTopicId(date: Date): string {
  return CHALLENGE_TOPICS[isoWeek(date) % CHALLENGE_TOPICS.length] ?? 'photosynthesis';
}
