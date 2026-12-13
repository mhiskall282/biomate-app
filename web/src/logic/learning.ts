// Mastery tracking and spaced review (ported from the Android LearningRepository, with audit fixes:
// review dates are whole calendar days, the interval is capped, and boundaries are inclusive).

export type Mastery = 'Low' | 'Developing' | 'Secure';
export type Confidence = 'Low' | 'Medium' | 'High';

export interface TopicProgress {
  topicId: string;
  lastScore: number;
  averageScore: number;
  attempts: number;
  lastStudied: number;
  confidence: Confidence;
  mastery: Mastery;
}

export interface ReviewSchedule {
  topicId: string;
  nextReviewAt: number;
  intervalDays: number;
  lastScore: number;
  /** When this schedule last changed (epoch ms); used to merge devices when syncing. */
  updatedAt?: number;
}

export const MAX_REVIEW_INTERVAL_DAYS = 60;

export function masteryFor(averageScore: number): Mastery {
  if (averageScore >= 85) return 'Secure';
  if (averageScore >= 60) return 'Developing';
  return 'Low';
}

function clampScore(score: number): number {
  if (!Number.isFinite(score)) throw new RangeError('score must be a finite number');
  return Math.min(100, Math.max(0, score));
}

export function updateProgress(existing: TopicProgress | undefined, topicId: string, rawScore: number, now: number): TopicProgress {
  const score = clampScore(rawScore);
  const attempts = (existing?.attempts ?? 0) + 1;
  const averageScore = existing ? (existing.averageScore * existing.attempts + score) / attempts : score;
  let confidence: Confidence;
  if (attempts < 2) confidence = 'Low';
  else if (Math.abs(score - averageScore) <= 15) confidence = 'High';
  else confidence = 'Medium';
  return { topicId, lastScore: score, averageScore, attempts, lastStudied: now, confidence, mastery: masteryFor(averageScore) };
}

/** Start of the local calendar day `days` after `now`. */
export function startOfDayPlus(now: number, days: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function nextReview(existing: ReviewSchedule | undefined, topicId: string, rawScore: number, now: number): ReviewSchedule {
  const score = clampScore(rawScore);
  const current = existing?.intervalDays ?? 1;
  let intervalDays: number;
  // A stronger score must never be reviewed sooner than a weaker one: current*2+3 > current+3.
  if (score >= 90) intervalDays = current * 2 + 3;
  else if (score >= 70) intervalDays = current + 3;
  else intervalDays = 1;
  intervalDays = Math.min(intervalDays, MAX_REVIEW_INTERVAL_DAYS);
  return { topicId, nextReviewAt: startOfDayPlus(now, intervalDays), intervalDays, lastScore: score };
}

export function dueReviews(reviews: readonly ReviewSchedule[], now: number): ReviewSchedule[] {
  return reviews.filter((r) => r.nextReviewAt <= now).sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export interface Recommendation {
  topicId: string;
  reason: string;
}

export function recommend(progress: readonly TopicProgress[]): Recommendation | undefined {
  const weakest = [...progress].sort((a, b) => a.averageScore - b.averageScore)[0];
  if (!weakest) return undefined;
  const reason =
    weakest.mastery === 'Low'
      ? `You scored ${Math.round(weakest.lastScore)}% last time. Let's strengthen this before moving on.`
      : weakest.mastery === 'Developing'
        ? `You're making progress (${Math.round(weakest.averageScore)}% average). A bit more practice will secure it.`
        : 'A quick refresher keeps this one sharp.';
  return { topicId: weakest.topicId, reason };
}
