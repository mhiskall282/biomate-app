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
import { DB_NAME, MAX_SPECIMENS, closeDb, getDb, newUid, type Specimen, type Trial } from './db';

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
  await reviewStore.put({ ...review, updatedAt: now });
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

export async function saveTrial(trial: Omit<Trial, 'id' | 'createdAt' | 'uid'>, now = Date.now()): Promise<{ id: number; newBadges: BadgeInfo[] }> {
  const db = await getDb();
  const tx = db.transaction(['trials', 'game'], 'readwrite');
  const id = await tx.objectStore('trials').add({ ...trial, uid: newUid(), createdAt: now });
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
  const db = await getDb();
  const tx = db.transaction(['trials', 'meta'], 'readwrite');
  const trial = await tx.objectStore('trials').get(id);
  if (trial) {
    const meta = tx.objectStore('meta');
    const tombstones = (await meta.get('tombstones')) ?? [];
    await meta.put([...tombstones, trial.uid].slice(-1000), 'tombstones');
    await tx.objectStore('trials').delete(id);
  }
  await tx.done;
  notify();
}

export async function saveSpecimen(s: Omit<Specimen, 'id' | 'createdAt' | 'uid'>, now = Date.now()): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('specimens', 'readwrite');
  await tx.store.add({ ...s, uid: newUid(), createdAt: now });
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

// ---------- account sync (ADR-0007) ----------

/** Everything the server keeps for a signed-in learner; matches backend/src/services/sync.js. */
export interface LearningState {
  progress: TopicProgress[];
  reviews: (ReviewSchedule & { updatedAt?: number })[];
  trials: Omit<Trial, 'id'>[];
  specimens: Omit<Specimen, 'id'>[];
  game: GameState;
  tombstones: string[];
}

const strip = <T extends { id?: number }>(record: T): Omit<T, 'id'> => {
  const copy = { ...record };
  delete copy.id; // local auto-increment key; uid identifies records across devices
  return copy;
};

export async function exportLearningState(): Promise<LearningState> {
  const db = await getDb();
  const tx = db.transaction(['progress', 'reviews', 'trials', 'specimens', 'game', 'meta']);
  const [progress, reviews, trials, specimens, game, tombstones] = await Promise.all([
    tx.objectStore('progress').getAll(),
    tx.objectStore('reviews').getAll(),
    tx.objectStore('trials').getAll(),
    tx.objectStore('specimens').getAll(),
    tx.objectStore('game').get('state'),
    tx.objectStore('meta').get('tombstones'),
  ]);
  await tx.done;
  return {
    progress,
    reviews,
    // Clamp to the server's validation limits so one odd record can't block a whole sync.
    trials: trials.map(strip).map((t) => ({
      ...t,
      labTitle: t.labTitle.slice(0, 80),
      setup: t.setup.slice(0, 500),
      limitingFactor: (t.limitingFactor ?? '').slice(0, 120),
      ...(t.explanation ? { explanation: t.explanation.slice(0, 4000) } : {}),
    })),
    specimens: specimens.map(strip).map((x) => ({
      ...x,
      commonName: x.commonName.slice(0, 120),
      scientificName: x.scientificName.slice(0, 120),
      description: x.description.slice(0, 1000),
    })),
    game: { ...INITIAL_GAME_STATE, ...(game ?? {}) },
    tombstones: tombstones ?? [],
  };
}

/** Replaces local learner data with the merged state returned by the server, in one transaction. */
export async function importLearningState(state: LearningState): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['progress', 'reviews', 'trials', 'specimens', 'game', 'meta'], 'readwrite');
  const ops: Promise<unknown>[] = [];
  for (const name of ['progress', 'reviews', 'trials', 'specimens'] as const) ops.push(tx.objectStore(name).clear());
  await Promise.all(ops);
  for (const p of state.progress) void tx.objectStore('progress').put(p);
  for (const r of state.reviews) void tx.objectStore('reviews').put(r);
  for (const t of state.trials) void tx.objectStore('trials').add(t);
  for (const s of state.specimens) void tx.objectStore('specimens').add(s);
  void tx.objectStore('game').put({ ...INITIAL_GAME_STATE, ...state.game }, 'state');
  void tx.objectStore('meta').put(state.tombstones, 'tombstones');
  await tx.done;
  notify();
}
