import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { GameState } from '../logic/gamification';
import type { ReviewSchedule, TopicProgress } from '../logic/learning';

export interface Trial {
  id?: number;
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
}

export const DB_NAME = 'biomate';
export const DB_VERSION = 1;
export const MAX_SPECIMENS = 50;

let dbPromise: Promise<IDBPDatabase<BioMateDB>> | undefined;

/**
 * Versioned schema. Each future change adds a new `if (oldVersion < N)` block so existing learner
 * data is migrated, never dropped (replaces the prototype's destructive Room migration).
 */
export function getDb(): Promise<IDBPDatabase<BioMateDB>> {
  dbPromise ??= openDB<BioMateDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('progress', { keyPath: 'topicId' });
        db.createObjectStore('reviews', { keyPath: 'topicId' }).createIndex('byNextReview', 'nextReviewAt');
        db.createObjectStore('trials', { keyPath: 'id', autoIncrement: true }).createIndex('byCreatedAt', 'createdAt');
        db.createObjectStore('specimens', { keyPath: 'id', autoIncrement: true }).createIndex('byCreatedAt', 'createdAt');
        db.createObjectStore('game');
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
