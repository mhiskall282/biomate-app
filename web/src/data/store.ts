// Learner-data operations. Every read-modify-write runs inside one IndexedDB transaction so
// concurrent updates (e.g. streak + XP on startup) cannot overwrite each other.
import {
  applyQuizCompletion,
  applyTrialSaved,
  type BadgeInfo,
  INITIAL_GAME_STATE,
  newlyUnlocked,
  recordDailyActivity,
  type GameState,
} from '../logic/gamification';
import { nextReview, updateProgress, type ReviewSchedule, type TopicProgress } from '../logic/learning';
import { DB_NAME, MAX_SPECIMENS, closeDb, getDb, type Specimen, type Trial } from './db';

type Listener = () => void;
const listeners = new Set<Listener>();
/** Lets screens refresh when learner data changes elsewhere in the app. */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function notify() {
  listeners.forEach((l) => l());
}

export async function getGameState(): Promise<GameState> {
  return { ...INITIAL_GAME_STATE, ...((await (await getDb()).get('game', 'state')) ?? {}) };
}

async function updateGame(fn: (s: GameState) => GameState): Promise<{ before: GameState; after: GameState }> {
  const db = await getDb();
  const tx = db.transaction('game', 'readwrite');
  const before = { ...INITIAL_GAME_STATE, ...((await tx.store.get('state')) ?? {}) };
  const after = fn(before);
  if (after !== before) await tx.store.put(after, 'state');
  await tx.done;
  if (after !== before) notify();
  return { before, after };
}

export async function recordDailyActivityNow(now = new Date()): Promise<GameState> {
  return (await updateGame((s) => recordDailyActivity(s, now))).after;
}

export async function awardXp(amount: number): Promise<void> {
  await updateGame((s) => ({ ...s, totalXp: s.totalXp + amount }));
}

export interface QuizOutcome {
  progress: TopicProgress;
  review: ReviewSchedule;
  xpGained: number;
  newBadges: BadgeInfo[];
}

export async function recordQuizResult(topicId: string, scorePercent: number, now = Date.now()): Promise<QuizOutcome> {
  const db = await getDb();
  const tx = db.transaction(['progress', 'reviews', 'game'], 'readwrite');
  const progressStore = tx.objectStore('progress');
  const progress = updateProgress(await progressStore.get(topicId), topicId, scorePercent, now);
  await progressStore.put(progress);
  const reviewStore = tx.objectStore('reviews');
  const review = nextReview(await reviewStore.get(topicId), topicId, scorePercent, now);
  await reviewStore.put(review);
  const all = await progressStore.getAll();
  const secure = all.filter((p) => p.mastery === 'Secure').length;
  const gameStore = tx.objectStore('game');
  const before = { ...INITIAL_GAME_STATE, ...((await gameStore.get('state')) ?? {}) };
  const after = applyQuizCompletion(before, progress.lastScore, secure, now);
  await gameStore.put(after, 'state');
  await tx.done;
  notify();
  return { progress, review, xpGained: after.totalXp - before.totalXp, newBadges: newlyUnlocked(before, after) };
}

export async function listProgress(): Promise<TopicProgress[]> {
  return (await getDb()).getAll('progress');
}

export async function getProgress(topicId: string): Promise<TopicProgress | undefined> {
  return (await getDb()).get('progress', topicId);
}

export async function listReviews(): Promise<ReviewSchedule[]> {
  return (await getDb()).getAll('reviews');
}

export async function saveTrial(trial: Omit<Trial, 'id' | 'createdAt'>, now = Date.now()): Promise<{ id: number; newBadges: BadgeInfo[] }> {
  const db = await getDb();
  const tx = db.transaction(['trials', 'game'], 'readwrite');
  const id = await tx.objectStore('trials').add({ ...trial, createdAt: now });
  const gameStore = tx.objectStore('game');
  const before = { ...INITIAL_GAME_STATE, ...((await gameStore.get('state')) ?? {}) };
  const after = applyTrialSaved(before, now);
  await gameStore.put(after, 'state');
  await tx.done;
  notify();
  return { id, newBadges: newlyUnlocked(before, after) };
}

export async function listTrials(): Promise<Trial[]> {
  return (await (await getDb()).getAllFromIndex('trials', 'byCreatedAt')).reverse();
}

export async function setTrialExplanation(id: number, explanation: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('trials', 'readwrite');
  const trial = await tx.store.get(id);
  if (trial) await tx.store.put({ ...trial, explanation });
  await tx.done;
  notify();
}

export async function deleteTrial(id: number): Promise<void> {
  await (await getDb()).delete('trials', id);
  notify();
}

export async function saveSpecimen(s: Omit<Specimen, 'id' | 'createdAt'>, now = Date.now()): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('specimens', 'readwrite');
  await tx.store.add({ ...s, createdAt: now });
  // Keep storage bounded: drop the oldest beyond the limit.
  const keys = await tx.store.index('byCreatedAt').getAllKeys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_SPECIMENS))) await tx.store.delete(key);
  await tx.done;
  notify();
}

export async function listSpecimens(): Promise<Specimen[]> {
  return (await (await getDb()).getAllFromIndex('specimens', 'byCreatedAt')).reverse();
}

/** Permanently deletes all learner data on this device. */
export async function deleteAllData(): Promise<void> {
  await closeDb();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    // Still blocked after other tabs were asked to close (db.ts `blocking`): report it, don't pretend.
    req.onblocked = () => {
      const timer = setTimeout(() => reject(new Error('blocked')), 3000);
      req.addEventListener('success', () => clearTimeout(timer));
    };
  });
  notify();
}
