// Pure units: password policy/hashing, sync merge properties, migrations.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { openDatabase } from '../src/db/index.js';
import { listMigrations, runMigrations } from '../src/db/migrate.js';
import {
  generatePassphrase,
  hashPassword,
  isPwned,
  MIN_PASSWORD_LENGTH,
  passwordProblem,
  verifyPassword,
} from '../src/services/passwords.js';
import { EMPTY_STATE, MAX_SPECIMENS, mergeStates, validateState } from '../src/services/sync.js';

describe('passwords', () => {
  it('hashes with scrypt (OWASP minimum) and verifies', async () => {
    const h = await hashPassword('correct horse battery staple');
    assert.match(h, /^scrypt\$131072\$8\$1\$/);
    assert.equal(await verifyPassword('correct horse battery staple', h), true);
    assert.equal(await verifyPassword('correct horse battery stapler', h), false);
    assert.notEqual(h, await hashPassword('correct horse battery staple')); // salted
    assert.equal(await verifyPassword('x', 'garbage'), false);
  });

  it('applies the NIST policy: length in code points, blocklist, no username', () => {
    assert.equal(MIN_PASSWORD_LENGTH, 15);
    assert.match(passwordProblem('short'), /at least 15/);
    assert.equal(passwordProblem('mango river cloud'), null);
    assert.match(passwordProblem('passwordpassword'), /too common/);
    assert.match(passwordProblem('aaaaaaaaaaaaaaaaaaaa'), /too common/);
    assert.match(passwordProblem('my name is kwame ok', { username: 'kwame' }), /username/);
    assert.match(passwordProblem('x'.repeat(129)), /at most 128/);
    assert.equal(passwordProblem('🌍🌍🌍🌍🌍🌍🌍🌍🌍🌍🌍🌍🌍🌍🌿'), null); // 15 code points
  });

  it('generates memorable passphrases that satisfy the policy', () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassphrase();
      assert.equal(passwordProblem(p), null, p);
    }
  });

  it('checks Have I Been Pwned by k-anonymity and fails open', async () => {
    let url;
    const fakeFetch = async (u) => {
      url = u;
      // SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
      return new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:3861493\r\n0000000000000000000000000000000000A:0');
    };
    assert.equal(await isPwned('password', { fetchImpl: fakeFetch }), true);
    assert.equal(url, 'https://api.pwnedpasswords.com/range/5BAA6');
    assert.equal(await isPwned('something else entirely', { fetchImpl: fakeFetch }), false);
    assert.equal(await isPwned('password', { fetchImpl: async () => { throw new Error('offline'); } }), false);
  });
});

describe('sync merge', () => {
  const p = (topicId, lastStudied, attempts, lastScore) => ({
    topicId, lastScore, averageScore: lastScore, attempts, lastStudied, confidence: 'Low', mastery: 'Low',
  });
  const t = (uid, createdAt, explanation) => ({
    uid, labId: 'enzyme', labTitle: 'Enzyme', setup: 's', resultPercent: 10, limitingFactor: '', createdAt, ...(explanation ? { explanation } : {}),
  });
  const a = validateState({
    progress: [p('dna', 10, 3, 40), p('cells', 50, 1, 90)],
    reviews: [{ topicId: 'dna', nextReviewAt: 100, intervalDays: 1, lastScore: 40, updatedAt: 10 }],
    trials: [t('x', 1), t('y', 2)],
    game: { totalXp: 100, currentStreak: 2, longestStreak: 5, lastActiveDate: '2026-12-10', quizzesCompleted: 4, trialsSaved: 2, badges: { a: 5 } },
  });
  const b = validateState({
    progress: [p('dna', 20, 2, 80)],
    reviews: [{ topicId: 'dna', nextReviewAt: 500, intervalDays: 5, lastScore: 80, updatedAt: 20 }],
    trials: [t('y', 2, 'explained'), t('z', 3)],
    game: { totalXp: 80, currentStreak: 1, longestStreak: 1, lastActiveDate: '2026-12-12', quizzesCompleted: 6, trialsSaved: 1, badges: { a: 3, b: 7 } },
    tombstones: ['x'],
  });

  it('is commutative and idempotent', () => {
    const ab = mergeStates(a, b);
    assert.deepEqual(ab, mergeStates(b, a));
    assert.deepEqual(mergeStates(ab, ab), ab);
    assert.deepEqual(mergeStates(ab, a), ab);
    assert.deepEqual(mergeStates(EMPTY_STATE, ab), ab);
  });

  it('applies the documented rules', () => {
    const m = mergeStates(a, b);
    const dna = m.progress.find((x) => x.topicId === 'dna');
    assert.equal(dna.lastScore, 80);
    assert.equal(dna.attempts, 3);
    assert.equal(m.reviews[0].intervalDays, 5);
    assert.deepEqual(m.trials.map((x) => x.uid), ['z', 'y']);
    assert.equal(m.trials.find((x) => x.uid === 'y').explanation, 'explained');
    assert.equal(m.game.totalXp, 100);
    assert.equal(m.game.quizzesCompleted, 6);
    assert.equal(m.game.lastActiveDate, '2026-12-12');
    assert.equal(m.game.currentStreak, 1);
    assert.equal(m.game.longestStreak, 5);
    assert.deepEqual(m.game.badges, { a: 3, b: 7 });
  });

  it('caps specimens and validates sizes', () => {
    const specimens = Array.from({ length: MAX_SPECIMENS + 10 }, (_, i) => ({
      uid: `s${i}`, commonName: 'Leaf', scientificName: 'X', confidencePercent: 50, description: 'd', createdAt: i,
    }));
    const m = mergeStates(EMPTY_STATE, validateState({ specimens }));
    assert.equal(m.specimens.length, MAX_SPECIMENS);
    assert.equal(m.specimens[0].uid, `s${MAX_SPECIMENS + 9}`);
    assert.throws(() => validateState({ trials: [{ uid: 'bad uid!' }] }), /trials\[0\]/);
    assert.throws(() => validateState([]), /state/);
    assert.throws(() => validateState({ game: { lastActiveDate: 'yesterday' } }), /lastActiveDate/);
  });
});

describe('migrations', () => {
  it('apply once, in order, and are recorded', async () => {
    const db = await openDatabase({ dataDir: '' });
    try {
      const migrations = listMigrations();
      assert.ok(migrations.length >= 1);
      assert.deepEqual(await runMigrations(db), []); // already applied by openDatabase
      const { rows } = await db.query('SELECT id FROM schema_migrations ORDER BY id');
      assert.deepEqual(rows.map((r) => r.id), migrations.map((m) => m.id));
    } finally {
      await db.close();
    }
  });
});
