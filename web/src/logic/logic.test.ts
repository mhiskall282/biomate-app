import { describe, expect, it } from 'vitest';
import {
  applyQuizCompletion,
  applyTrialSaved,
  INITIAL_GAME_STATE,
  isoWeek,
  localDateKey,
  newlyUnlocked,
  recordDailyActivity,
  weeklyChallengeTopicId,
  xpForQuiz,
} from './gamification';
import { dueReviews, MAX_REVIEW_INTERVAL_DAYS, masteryFor, nextReview, recommend, startOfDayPlus, updateProgress } from './learning';
import { enzymeRate, foodWeb } from './models';
import { gradeQuiz, type QuizQuestion } from './quiz';

const NOW = new Date(2026, 11, 13, 15, 30).getTime(); // 13 Dec 2026, 15:30 local

describe('mastery and progress', () => {
  it('maps averages to mastery with inclusive boundaries', () => {
    expect(masteryFor(85)).toBe('Secure');
    expect(masteryFor(84.9)).toBe('Developing');
    expect(masteryFor(60)).toBe('Developing');
    expect(masteryFor(59.9)).toBe('Low');
  });

  it('first attempt has low confidence and averages correctly afterwards', () => {
    const p1 = updateProgress(undefined, 'dna', 50, NOW);
    expect(p1).toMatchObject({ attempts: 1, averageScore: 50, confidence: 'Low', mastery: 'Low' });
    const p2 = updateProgress(p1, 'dna', 100, NOW);
    expect(p2).toMatchObject({ attempts: 2, averageScore: 75, mastery: 'Developing', confidence: 'Medium' });
    const p3 = updateProgress(p2, 'dna', 80, NOW);
    expect(p3.averageScore).toBeCloseTo(76.667, 2);
    expect(p3.confidence).toBe('High');
  });

  it('clamps scores and rejects non-numbers', () => {
    expect(updateProgress(undefined, 'x', 150, NOW).lastScore).toBe(100);
    expect(updateProgress(undefined, 'x', -5, NOW).lastScore).toBe(0);
    expect(() => updateProgress(undefined, 'x', Number.NaN, NOW)).toThrow(RangeError);
  });
});

describe('spaced review', () => {
  it('uses inclusive 90/70 boundaries (prototype bug fixed)', () => {
    expect(nextReview(undefined, 't', 90, NOW).intervalDays).toBe(5);
    expect(nextReview(undefined, 't', 70, NOW).intervalDays).toBe(4);
    expect(nextReview(undefined, 't', 69, NOW).intervalDays).toBe(1);
    // Ordering: for any current interval, a higher band is never scheduled sooner.
    for (const current of [1, 2, 4, 10, 30]) {
      const prev = { topicId: 't', nextReviewAt: 0, intervalDays: current, lastScore: 80 };
      const high = nextReview(prev, 't', 95, NOW).intervalDays;
      const mid = nextReview(prev, 't', 75, NOW).intervalDays;
      const low = nextReview(prev, 't', 40, NOW).intervalDays;
      expect(high).toBeGreaterThanOrEqual(mid);
      expect(mid).toBeGreaterThan(low);
    }
  });

  it('doubles strong reviews, caps the interval and resets on poor reviews', () => {
    let r = nextReview(undefined, 't', 95, NOW);
    for (let i = 0; i < 10; i++) r = nextReview(r, 't', 95, NOW);
    expect(r.intervalDays).toBe(MAX_REVIEW_INTERVAL_DAYS);
    expect(nextReview(r, 't', 10, NOW).intervalDays).toBe(1);
  });

  it('schedules on calendar-day boundaries and finds due reviews', () => {
    const r = nextReview(undefined, 't', 50, NOW);
    expect(r.nextReviewAt).toBe(startOfDayPlus(NOW, 1));
    expect(new Date(r.nextReviewAt).getHours()).toBe(0);
    const later = startOfDayPlus(NOW, 1) + 1;
    expect(dueReviews([r], NOW)).toHaveLength(0);
    expect(dueReviews([r], later)).toHaveLength(1);
  });

  it('recommends the weakest topic', () => {
    const a = updateProgress(undefined, 'a', 40, NOW);
    const b = updateProgress(undefined, 'b', 90, NOW);
    expect(recommend([b, a])?.topicId).toBe('a');
    expect(recommend([b, a])?.reason).toMatch(/40%/);
    expect(recommend([])).toBeUndefined();
  });
});

describe('quiz grading', () => {
  const qs: QuizQuestion[] = [
    { type: 'mcq', prompt: 'a', options: ['1', '2', '3', '4'], answerIndex: 2, explanation: '' },
    { type: 'true_false', prompt: 'b', options: ['True', 'False'], answerIndex: 0, explanation: '' },
  ];
  it('scores correct answers and counts unanswered as wrong', () => {
    expect(gradeQuiz(qs, new Map([[0, 2], [1, 0]]))).toEqual({ correct: 2, total: 2, percent: 100 });
    expect(gradeQuiz(qs, new Map([[0, 2]]))).toEqual({ correct: 1, total: 2, percent: 50 });
  });
  it('never records an ungradable quiz as 0% (prototype bug fixed)', () => {
    expect(gradeQuiz([], new Map())).toBeUndefined();
    expect(gradeQuiz([{ ...qs[0]!, answerIndex: 9 }], new Map())).toBeUndefined();
  });
});

describe('gamification', () => {
  const day = (d: number) => new Date(2026, 11, d, 9, 0);

  it('advances streak on consecutive days, ignores repeats, resets after a gap', () => {
    let s = recordDailyActivity(INITIAL_GAME_STATE, day(1));
    expect(s.currentStreak).toBe(1);
    expect(recordDailyActivity(s, day(1))).toBe(s);
    s = recordDailyActivity(s, day(2));
    expect(s.currentStreak).toBe(2);
    s = recordDailyActivity(s, day(5));
    expect(s).toMatchObject({ currentStreak: 1, longestStreak: 2 });
  });

  it('handles month boundaries and unlocks the 7-day badge', () => {
    let s = INITIAL_GAME_STATE;
    for (let i = 0; i < 7; i++) s = recordDailyActivity(s, new Date(2026, 10, 27 + i, 8));
    expect(s.currentStreak).toBe(7);
    expect(s.badges.streak_7).toBeDefined();
  });

  it('awards quiz XP and badges', () => {
    expect(xpForQuiz(0)).toBe(2);
    expect(xpForQuiz(100)).toBe(20);
    const before = { ...INITIAL_GAME_STATE, quizzesCompleted: 9 };
    const after = applyQuizCompletion(before, 100, 3, NOW);
    expect(after.totalXp).toBe(20);
    expect(newlyUnlocked(before, after).map((b) => b.id).sort()).toEqual(['perfect_score', 'quiz_marathon', 'topic_master']);
    expect(newlyUnlocked(after, applyQuizCompletion(after, 100, 3, NOW))).toEqual([]);
  });

  it('awards trial XP and first-trial badge once', () => {
    const s1 = applyTrialSaved(INITIAL_GAME_STATE, NOW);
    const s2 = applyTrialSaved(s1, NOW + 1);
    expect(s2).toMatchObject({ totalXp: 20, trialsSaved: 2 });
    expect(s2.badges.first_trial).toBe(NOW);
  });

  it('formats local dates and computes ISO weeks', () => {
    expect(localDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(isoWeek(new Date(2026, 0, 1))).toBe(1);
    expect(isoWeek(new Date(2026, 11, 31))).toBe(53);
    expect(typeof weeklyChallengeTopicId(new Date(NOW))).toBe('string');
  });
});

describe('simulation models', () => {
  it('enzyme rate peaks near 37 °C / pH 7 and denatures at extremes', () => {
    const optimum = enzymeRate({ temperature: 37, ph: 7, substrate: 100 });
    expect(optimum.ratePercent).toBe(83);
    expect(optimum.limitingFactor).toBe('Substrate concentration');
    expect(enzymeRate({ temperature: 60, ph: 7, substrate: 50 })).toMatchObject({ denatured: true, ratePercent: 0 });
    expect(enzymeRate({ temperature: 37, ph: 2, substrate: 50 }).denatured).toBe(true);
    expect(enzymeRate({ temperature: 37, ph: 7, substrate: 0 }).ratePercent).toBe(0);
  });

  it('food web: removing grass collapses the chain and hawks now matter', () => {
    const base = { grass: 80, grasshoppers: 60, frogs: 50, snakes: 35, hawks: 25 };
    expect(foodWeb({ ...base, grass: 0 }).frogSupport).toBe(0);
    const fewHawks = foodWeb({ ...base, hawks: 0 });
    const manyHawks = foodWeb({ ...base, hawks: 50 });
    expect(fewHawks.snakeSupport).toBeGreaterThan(manyHawks.snakeSupport);
    expect(manyHawks.snakePredationPressure).toBeGreaterThan(0);
  });
});
