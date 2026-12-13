import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it } from 'vitest';
import { parseClassList } from '../pages/Admin';
import { closeDb, DB_NAME } from './db';
import {
  deleteAllData,
  deleteTrial,
  exportLearningState,
  importLearningState,
  listReviews,
  listTrials,
  recordQuizResult,
  saveSpecimen,
  saveTrial,
} from './store';

beforeEach(async () => {
  await deleteAllData();
});

describe('IndexedDB schema v2 (accounts and sync)', () => {
  it('upgrades a v1 database without losing trials or specimens, giving each a uid', async () => {
    await closeDb();
    const v1 = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore('progress', { keyPath: 'topicId' });
        db.createObjectStore('reviews', { keyPath: 'topicId' }).createIndex('byNextReview', 'nextReviewAt');
        db.createObjectStore('trials', { keyPath: 'id', autoIncrement: true }).createIndex('byCreatedAt', 'createdAt');
        db.createObjectStore('specimens', { keyPath: 'id', autoIncrement: true }).createIndex('byCreatedAt', 'createdAt');
        db.createObjectStore('game');
      },
    });
    await v1.add('trials', { labId: 'enzyme', labTitle: 'Enzyme', setup: 'old', resultPercent: 40, limitingFactor: '', createdAt: 1 });
    await v1.add('specimens', { commonName: 'Leaf', scientificName: 'X', confidencePercent: 60, description: 'd', createdAt: 2 });
    v1.close();

    const trials = await listTrials();
    expect(trials).toHaveLength(1);
    expect(trials[0]?.setup).toBe('old');
    expect(trials[0]?.uid).toMatch(/^[0-9a-f]{32}$/);
    const state = await exportLearningState();
    expect(state.specimens[0]?.uid).toMatch(/^[0-9a-f]{32}$/);
    expect(state.tombstones).toEqual([]);
  });
});

describe('sync export and import', () => {
  it('exports everything without local ids, and import replaces local data', async () => {
    await recordQuizResult('dna', 80, 1000);
    await saveTrial({ labId: 'enzyme', labTitle: 'Enzyme', setup: 's', resultPercent: 10, limitingFactor: 'x'.repeat(300) });
    await saveSpecimen({ commonName: 'Leaf', scientificName: 'X', confidencePercent: 50, description: 'd' });
    const state = await exportLearningState();
    expect(state.progress).toHaveLength(1);
    expect(state.reviews[0]?.updatedAt).toBe(1000);
    expect(state.trials[0]).not.toHaveProperty('id');
    expect(state.trials[0]?.limitingFactor).toHaveLength(120); // clamped to the server limit
    expect(state.game.quizzesCompleted).toBe(1);

    await importLearningState({ ...state, trials: [], progress: [], reviews: [], tombstones: ['abc'] });
    expect(await listTrials()).toEqual([]);
    expect(await listReviews()).toEqual([]);
    expect((await exportLearningState()).tombstones).toEqual(['abc']);
  });

  it('records a tombstone when a trial is deleted so other devices drop it too', async () => {
    const { id } = await saveTrial({ labId: 'enzyme', labTitle: 'Enzyme', setup: 's', resultPercent: 10, limitingFactor: '' });
    const [trial] = await listTrials();
    await deleteTrial(id);
    expect(await listTrials()).toEqual([]);
    expect((await exportLearningState()).tombstones).toEqual([trial?.uid]);
  });
});

describe('parseClassList', () => {
  it('reads "username, display name" lines and skips blanks and comments', () => {
    expect(parseClassList('# class 2B\n jss2b.ama , Ama Mensah\n\njss2b.kofi\tKofi Boateng\njss2b.esi')).toEqual([
      { username: 'jss2b.ama', displayName: 'Ama Mensah' },
      { username: 'jss2b.kofi', displayName: 'Kofi Boateng' },
      { username: 'jss2b.esi' },
    ]);
  });
});
