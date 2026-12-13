import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { GameState } from '../logic/gamification';
import type { ReviewSchedule, TopicProgress } from '../logic/learning';

export interface Trial {
  id?: number;
  /** Stable id across devices (sync); added in schema v2. */
  uid: string;
  labId: string;
  labTitle: string;
  setup: string;
  resultPercent: number;
  limitingFactor: string;
  explanation?: string;
  createdAt: number;
}

export interface Specimen {
  id?: number;
  uid: string;
  commonName: string;
  scientificName: string;
  confidencePercent: number;
  description: string;
  createdAt: number;
}

interface BioMateDB extends DBSchema {
  progress: { key: string; value: TopicProgress };
  reviews: { key: string; value: ReviewSchedule; indexes: { byNextReview: number } };
  trials: { key: number; value: Trial; indexes: { byCreatedAt: number } };
  specimens: { key: number; value: Specimen; indexes: { byCreatedAt: number } };
  game: { key: 'state'; value: GameState };
  /** v2: uids of trials/specimens deleted on this device, so a sync doesn't bring them back. */
  meta: { key: 'tombstones'; value: string[] };
}

export function newUid(): string {
  return crypto.randomUUID().replace(/-/g, '');
}

export const DB_NAME = 'biomate';
export const DB_VERSION = 2;
export const MAX_SPECIMENS = 50;

let dbPromise: Promise<IDBPDatabase<BioMateDB>> | undefined;

/**
 * Versioned schema. Each future change adds a new `if (oldVersion < N)` block so existing learner
 * data is migrated, never dropped (replaces the prototype's destructive Room migration).
 */
export function getDb(): Promise<IDBPDatabase<BioMateDB>> {
  dbPromise ??= openDB<BioMateDB>(DB_NAME, DB_VERSION, {
    async upgrade(db, oldVersion, _newVersion, tx) {
      if (oldVersion < 1) {
        db.createObjectStore('progress', { keyPath: 'topicId' });
        db.createObjectStore('reviews', { keyPath: 'topicId' }).createIndex('byNextReview', 'nextReviewAt');
        db.createObjectStore('trials', { keyPath: 'id', autoIncrement: true }).createIndex('byCreatedAt', 'createdAt');
        db.createObjectStore('specimens', { keyPath: 'id', autoIncrement: true }).createIndex('byCreatedAt', 'createdAt');
        db.createObjectStore('game');
      }
      if (oldVersion < 2) {
        // Accounts and sync (ADR-0007): give existing records a stable uid; keep all data.
        db.createObjectStore('meta');
        for (const name of ['trials', 'specimens'] as const) {
          let cursor = await tx.objectStore(name).openCursor();
          while (cursor) {
            if (!cursor.value.uid) await cursor.update({ ...cursor.value, uid: newUid() });
            cursor = await cursor.continue();
          }
        }
      }
    },
    blocked() {
      console.warn('BioMate storage upgrade is waiting for other open tabs to close.');
    },
    // Another tab is deleting or upgrading the database: release our connection so it can proceed.
    blocking() {
      void closeDb();
    },
  });
  return dbPromise;
}

/** Test helper: forget the cached connection (used after deleting the database). */
export async function closeDb(): Promise<void> {
  if (dbPromise) (await dbPromise).close();
  dbPromise = undefined;
}
