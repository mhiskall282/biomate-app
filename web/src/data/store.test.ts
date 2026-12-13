import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteAllData,
  getGameState,
  listProgress,
  listReviews,
  listSpecimens,
  listTrials,
  recordDailyActivityNow,
  recordQuizResult,
  saveSpecimen,
  saveTrial,
  setTrialExplanation,
} from './store';

beforeEach(async () => {
  await deleteAllData();
});

describe('store (IndexedDB)', () => {
  it('records a quiz atomically: progress, review and XP together', async () => {
    const out = await recordQuizResult('dna', 100, new Date(2026, 11, 13).getTime());
    expect(out.xpGained).toBe(20);
    expect(out.newBadges.map((b) => b.id)).toContain('perfect_score');
    expect(await listProgress()).toHaveLength(1);
    expect((await listReviews())[0]?.intervalDays).toBe(2);
    expect((await getGameState()).quizzesCompleted).toBe(1);
  });

  it('does not lose updates when XP-changing operations run concurrently', async () => {
    await Promise.all([
      recordDailyActivityNow(new Date(2026, 11, 13)),
      recordQuizResult('a', 50),
      recordQuizResult('b', 50),
      saveTrial({ labId: 'enzyme', labTitle: 'Enzyme', setup: 's', resultPercent: 10, limitingFactor: 'pH' }),
    ]);
    const s = await getGameState();
    expect(s.totalXp).toBe(10 + 10 + 10);
    expect(s.quizzesCompleted).toBe(2);
    expect(s.currentStreak).toBe(1);
  });

  it('saves trials newest first and attaches explanations', async () => {
    const a = await saveTrial({ labId: 'x', labTitle: 'X', setup: '1', resultPercent: 1, limitingFactor: '' }, 1);
    await saveTrial({ labId: 'y', labTitle: 'Y', setup: '2', resultPercent: 2, limitingFactor: '' }, 2);
    await setTrialExplanation(a.id, 'Because...');
    const trials = await listTrials();
    expect(trials.map((t) => t.labId)).toEqual(['y', 'x']);
    expect(trials[1]?.explanation).toBe('Because...');
    expect(a.newBadges.map((b) => b.id)).toEqual(['first_trial']);
  });

  it('keeps specimen history bounded', async () => {
    for (let i = 0; i < 52; i++) {
      await saveSpecimen({ commonName: `s${i}`, scientificName: '', confidencePercent: 50, description: '' }, i);
    }
    const list = await listSpecimens();
    expect(list).toHaveLength(50);
    expect(list[0]?.commonName).toBe('s51');
  });

  it('deleteAllData wipes everything', async () => {
    await recordQuizResult('dna', 80);
    await deleteAllData();
    expect(await listProgress()).toEqual([]);
    expect((await getGameState()).totalXp).toBe(0);
  });
});
