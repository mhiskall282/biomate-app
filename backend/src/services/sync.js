// Learning-state sync (ADR-0007). Pure functions: validate a client state, and merge two states.
// The merge is deterministic, commutative and idempotent, so devices can sync in any order:
//   progress  : per topic, the record studied most recently; attempts = max
//   reviews   : per topic, the most recently updated schedule
//   trials    : union by uid, minus tombstones, newest MAX_TRIALS kept
//   specimens : union by uid, minus tombstones, newest MAX_SPECIMENS kept
//   game      : counters = max, badges = union (earliest unlock), streak from the latest active day
//   tombstones: union (deleted trial/specimen uids), newest MAX_TOMBSTONES kept
import { badRequest } from '../errors.js';

export const MAX_TRIALS = 300;
export const MAX_SPECIMENS = 50;
export const MAX_TOMBSTONES = 1000;
const MASTERY = ['Low', 'Developing', 'Secure'];
const CONFIDENCE = ['Low', 'Medium', 'High'];

export const EMPTY_STATE = Object.freeze({
  progress: [],
  reviews: [],
  trials: [],
  specimens: [],
  game: {
    totalXp: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: '',
    quizzesCompleted: 0,
    trialsSaved: 0,
    badges: {},
  },
  tombstones: [],
});

// ---------- validation (rejects anything malformed or oversized with a 400) ----------
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const isNum = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isId = (v) => isStr(v, 64) && /^[A-Za-z0-9_-]{1,64}$/.test(v);

function check(cond, path) {
  if (!cond) throw badRequest(`Invalid sync data at ${path}.`);
}

function list(value, path, max) {
  check(Array.isArray(value), path);
  check(value.length <= max, `${path} (too many items)`);
  return value;
}

export function validateState(input) {
  check(input && typeof input === 'object' && !Array.isArray(input), 'state');
  const s = { ...EMPTY_STATE, ...input };
  const progress = list(s.progress, 'progress', 200).map((p, i) => {
    const at = `progress[${i}]`;
    check(p && isId(p.topicId), at);
    check(isNum(p.lastScore, 0, 100) && isNum(p.averageScore, 0, 100) && isNum(p.attempts, 0, 100000) && isNum(p.lastStudied), at);
    check(MASTERY.includes(p.mastery) && CONFIDENCE.includes(p.confidence), at);
    return {
      topicId: p.topicId,
      lastScore: p.lastScore,
      averageScore: p.averageScore,
      attempts: Math.floor(p.attempts),
      lastStudied: p.lastStudied,
      confidence: p.confidence,
      mastery: p.mastery,
    };
  });
  const reviews = list(s.reviews, 'reviews', 200).map((r, i) => {
    const at = `reviews[${i}]`;
    check(r && isId(r.topicId) && isNum(r.nextReviewAt) && isNum(r.intervalDays, 0, 366) && isNum(r.lastScore, 0, 100), at);
    check(r.updatedAt === undefined || isNum(r.updatedAt), at);
    return {
      topicId: r.topicId,
      nextReviewAt: r.nextReviewAt,
      intervalDays: r.intervalDays,
      lastScore: r.lastScore,
      updatedAt: r.updatedAt ?? 0,
    };
  });
  const trials = list(s.trials, 'trials', MAX_TRIALS * 2).map((t, i) => {
    const at = `trials[${i}]`;
    check(t && isId(t.uid) && isId(t.labId) && isStr(t.labTitle, 80) && isStr(t.setup, 500), at);
    check(isNum(t.resultPercent, 0, 100) && isStr(t.limitingFactor ?? '', 120) && isNum(t.createdAt), at);
    check(t.explanation === undefined || isStr(t.explanation, 4000), at);
    const out = {
      uid: t.uid,
      labId: t.labId,
      labTitle: t.labTitle,
      setup: t.setup,
      resultPercent: t.resultPercent,
      limitingFactor: t.limitingFactor ?? '',
      createdAt: t.createdAt,
    };
    if (t.explanation !== undefined) out.explanation = t.explanation;
    return out;
  });
  const specimens = list(s.specimens, 'specimens', MAX_SPECIMENS * 2).map((x, i) => {
    const at = `specimens[${i}]`;
    check(x && isId(x.uid) && isStr(x.commonName, 120) && isStr(x.scientificName, 120), at);
    check(isNum(x.confidencePercent, 0, 100) && isStr(x.description, 1000) && isNum(x.createdAt), at);
    return {
      uid: x.uid,
      commonName: x.commonName,
      scientificName: x.scientificName,
      confidencePercent: x.confidencePercent,
      description: x.description,
      createdAt: x.createdAt,
    };
  });
  const g = s.game;
  check(g && typeof g === 'object', 'game');
  check(isNum(g.totalXp ?? 0) && isNum(g.currentStreak ?? 0, 0, 100000) && isNum(g.longestStreak ?? 0, 0, 100000), 'game');
  check(isNum(g.quizzesCompleted ?? 0) && isNum(g.trialsSaved ?? 0), 'game');
  check((g.lastActiveDate ?? '') === '' || /^\d{4}-\d{2}-\d{2}$/.test(g.lastActiveDate), 'game.lastActiveDate');
  const badgesIn = g.badges ?? {};
  check(typeof badgesIn === 'object' && !Array.isArray(badgesIn) && Object.keys(badgesIn).length <= 50, 'game.badges');
  const badges = {};
  for (const [id, at] of Object.entries(badgesIn)) {
    check(isId(id) && isNum(at), 'game.badges');
    badges[id] = at;
  }
  const game = {
    totalXp: g.totalXp ?? 0,
    currentStreak: g.currentStreak ?? 0,
    longestStreak: g.longestStreak ?? 0,
    lastActiveDate: g.lastActiveDate ?? '',
    quizzesCompleted: g.quizzesCompleted ?? 0,
    trialsSaved: g.trialsSaved ?? 0,
    badges,
  };
  const tombstones = list(s.tombstones, 'tombstones', MAX_TOMBSTONES * 2).map((u, i) => {
    check(isId(u), `tombstones[${i}]`);
    return u;
  });
  return { progress, reviews, trials, specimens, game, tombstones };
}

// ---------- merge ----------
const byKey = (items, key) => new Map(items.map((x) => [x[key], x]));

/** Stable tie-break so merge(a,b) === merge(b,a) even when timestamps are equal. */
const tieBreak = (a, b) => (JSON.stringify(a) >= JSON.stringify(b) ? a : b);

function mergeKeyed(a, b, key, pick) {
  const out = byKey(a, key);
  for (const item of b) {
    const existing = out.get(item[key]);
    out.set(item[key], existing ? pick(existing, item) : item);
  }
  return [...out.values()].sort((x, y) => (x[key] < y[key] ? -1 : 1));
}

function pickProgress(x, y) {
  const latest = x.lastStudied === y.lastStudied ? tieBreak(x, y) : x.lastStudied > y.lastStudied ? x : y;
  return { ...latest, attempts: Math.max(x.attempts, y.attempts) };
}

function pickReview(x, y) {
  if (x.updatedAt !== y.updatedAt) return x.updatedAt > y.updatedAt ? x : y;
  return tieBreak(x, y);
}

function pickRecord(x, y) {
  // Same uid on both sides: prefer the one with an AI explanation, then a stable tie-break.
  if (Boolean(x.explanation) !== Boolean(y.explanation)) return x.explanation ? x : y;
  return tieBreak(x, y);
}

function newest(items, max) {
  return [...items].sort((x, y) => y.createdAt - x.createdAt || (x.uid < y.uid ? -1 : 1)).slice(0, max);
}

function mergeGame(a, b) {
  const badges = { ...a.badges };
  for (const [id, at] of Object.entries(b.badges)) badges[id] = id in badges ? Math.min(badges[id], at) : at;
  const sortedBadges = Object.fromEntries(Object.entries(badges).sort(([x], [y]) => (x < y ? -1 : 1)));
  let streakFrom;
  if (a.lastActiveDate !== b.lastActiveDate) streakFrom = a.lastActiveDate > b.lastActiveDate ? a : b;
  else streakFrom = a.currentStreak >= b.currentStreak ? a : b;
  return {
    totalXp: Math.max(a.totalXp, b.totalXp),
    currentStreak: streakFrom.currentStreak,
    longestStreak: Math.max(a.longestStreak, b.longestStreak, streakFrom.currentStreak),
    lastActiveDate: streakFrom.lastActiveDate,
    quizzesCompleted: Math.max(a.quizzesCompleted, b.quizzesCompleted),
    trialsSaved: Math.max(a.trialsSaved, b.trialsSaved),
    badges: sortedBadges,
  };
}

export function mergeStates(a, b) {
  const tombstones = [...new Set([...a.tombstones, ...b.tombstones])].sort().slice(-MAX_TOMBSTONES);
  const dead = new Set(tombstones);
  return {
    progress: mergeKeyed(a.progress, b.progress, 'topicId', pickProgress),
    reviews: mergeKeyed(a.reviews, b.reviews, 'topicId', pickReview),
    trials: newest(mergeKeyed(a.trials, b.trials, 'uid', pickRecord).filter((t) => !dead.has(t.uid)), MAX_TRIALS),
    specimens: newest(mergeKeyed(a.specimens, b.specimens, 'uid', pickRecord).filter((s) => !dead.has(s.uid)), MAX_SPECIMENS),
    game: mergeGame(a.game, b.game),
    tombstones,
  };
}
