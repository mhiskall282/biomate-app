// Authentication, account administration, self-service privacy and sync, end to end over HTTP.
import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { cookieName } from '../src/http/middleware.js';
import { hashPassword } from '../src/services/passwords.js';
import { closeTestDb, makeApp, signIn } from './helpers.js';

after(closeTestDb);

const GOOD = 'mango river cloud lamp';
const GOOD2 = 'violet harbor teapot kiwi';

async function userWithPassword(ctx, { username, role = 'learner', password = GOOD, status = 'active', mustChangePassword = false }) {
  const user = await ctx.repos.users.create(null, { username, displayName: username, role, passwordHash: await hashPassword(password), mustChangePassword });
  if (status !== 'active') await ctx.repos.users.update(user.id, { status });
  return user;
}

const sessionCookie = (res, config) =>
  (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${cookieName(config)}=`))?.split(';')[0];

describe('sign-in, sessions and lockout', () => {
  it('signs in with a hardened session cookie and resolves the session', async () => {
    const { app, context, config } = await makeApp({ signedIn: false });
    await userWithPassword(context, { username: 'ama' });
    const res = await request(app).post('/v1/auth/login').send({ username: ' AMA ', password: GOOD }).expect(200);
    assert.equal(res.body.user.username, 'ama');
    assert.equal(res.body.user.password_hash, undefined);
    const raw = res.headers['set-cookie'].join(';');
    assert.match(raw, /HttpOnly/);
    assert.match(raw, /SameSite=Lax/);
    assert.equal(res.headers['cache-control'], 'no-store');
    const cookie = sessionCookie(res, config);
    const me = await request(app).get('/v1/auth/session').set('Cookie', cookie).expect(200);
    assert.equal(me.body.user.username, 'ama');
    // Only the hash of the token is stored.
    const token = cookie.split('=')[1];
    const { rows } = await context.repos.sessions.listForUser(me.body.user.id).then((r) => ({ rows: r }));
    assert.ok(rows.every((s) => s.id_hash !== token && s.id_hash.length === 64));
  });

  it('gives the same generic error for unknown users and wrong passwords', async () => {
    const { app, context } = await makeApp({ signedIn: false });
    await userWithPassword(context, { username: 'kofi' });
    const a = await request(app).post('/v1/auth/login').send({ username: 'kofi', password: 'wrong password here' }).expect(401);
    const b = await request(app).post('/v1/auth/login').send({ username: 'nobody', password: 'wrong password here' }).expect(401);
    assert.deepEqual(a.body, b.body);
    assert.equal(a.body.error.code, 'invalid_credentials');
  });

  it('locks the account after 5 failures, and an admin can unlock it', async () => {
    const { app, context } = await makeApp({ signedIn: false });
    const user = await userWithPassword(context, { username: 'esi' });
    for (let i = 0; i < 5; i++) await request(app).post('/v1/auth/login').send({ username: 'esi', password: 'nope nope nope nope' }).expect(401);
    const locked = await request(app).post('/v1/auth/login').send({ username: 'esi', password: GOOD }).expect(423);
    assert.equal(locked.body.error.code, 'account_locked');
    await context.repos.users.unlock(user.id);
    await request(app).post('/v1/auth/login').send({ username: 'esi', password: GOOD }).expect(200);
  });

  it('refuses disabled accounts and ends sessions that went idle', async () => {
    const { app, context, db, config } = await makeApp({ signedIn: false });
    await userWithPassword(context, { username: 'yaw', status: 'disabled' });
    const res = await request(app).post('/v1/auth/login').send({ username: 'yaw', password: GOOD }).expect(403);
    assert.equal(res.body.error.code, 'account_disabled');

    const { cookie } = await signIn(context, config, { username: 'boss', role: 'admin' });
    await request(app).get('/v1/auth/session').set('Cookie', cookie).expect(200);
    await db.query(`UPDATE sessions SET last_seen_at = now() - interval '31 minutes'`); // admin idle limit is 30 min
    assert.equal((await request(app).get('/v1/auth/session').set('Cookie', cookie).expect(200)).body.user, null);
  });

  it('logs out by deleting the server session', async () => {
    const { app, cookie } = await makeApp();
    await request(app).post('/v1/auth/logout').set('Cookie', cookie).expect(204);
    assert.equal((await request(app).get('/v1/auth/session').set('Cookie', cookie).expect(200)).body.user, null);
  });
});

describe('temporary passwords and password changes', () => {
  it('blocks everything except changing the password until a temporary password is replaced', async () => {
    const { app, context, config } = await makeApp({ signedIn: false });
    const user = await userWithPassword(context, { username: 'abena', mustChangePassword: true });
    const login = await request(app).post('/v1/auth/login').send({ username: 'abena', password: GOOD }).expect(200);
    assert.equal(login.body.user.mustChangePassword, true);
    const cookie = sessionCookie(login, config);
    const blocked = await request(app).post('/v1/tutor').set('Cookie', cookie).send({ question: 'hi' }).expect(403);
    assert.equal(blocked.body.error.code, 'password_change_required');
    await request(app).get('/v1/me/sessions').set('Cookie', cookie).expect(403);

    // A second device is signed out by the password change.
    const other = await signIn(context, config, { username: 'abena2' });
    void other;
    const second = await request(app).post('/v1/auth/login').send({ username: 'abena', password: GOOD }).expect(200);
    const secondCookie = sessionCookie(second, config);

    const weak = await request(app).post('/v1/me/password').set('Cookie', cookie).send({ currentPassword: GOOD, newPassword: 'short' }).expect(400);
    assert.equal(weak.body.error.code, 'weak_password');
    await request(app).post('/v1/me/password').set('Cookie', cookie).send({ currentPassword: GOOD, newPassword: GOOD2 }).expect(204);
    await request(app).get('/v1/me/sessions').set('Cookie', cookie).expect(200);
    assert.equal((await request(app).get('/v1/auth/session').set('Cookie', secondCookie).expect(200)).body.user, null);
    assert.equal((await context.repos.users.findById(user.id)).mustChangePassword, false);
  });

  it('rejects a wrong current password', async () => {
    const { app, context, config } = await makeApp({ signedIn: false });
    await userWithPassword(context, { username: 'akua' });
    const login = await request(app).post('/v1/auth/login').send({ username: 'akua', password: GOOD });
    const res = await request(app)
      .post('/v1/me/password')
      .set('Cookie', sessionCookie(login, config))
      .send({ currentPassword: 'not my password!!', newPassword: GOOD2 })
      .expect(400);
    assert.equal(res.body.error.code, 'invalid_credentials');
  });
});

describe('self-registration', () => {
  it('is closed by default and needs consent when open', async () => {
    const { app, context, config } = await makeApp({ signedIn: false });
    const body = { username: 'kwame', password: GOOD, displayName: 'Kwame', consent: true, guardianConsent: true };
    const closed = await request(app).post('/v1/auth/register').send(body).expect(403);
    assert.equal(closed.body.error.code, 'forbidden');
    await context.repos.settings.setMany({ registrationOpen: true });
    await request(app).post('/v1/auth/register').send({ ...body, consent: false }).expect(400);
    await request(app).post('/v1/auth/register').send({ ...body, password: 'kwamekwamekwame1' }).expect(400); // contains username
    const res = await request(app).post('/v1/auth/register').send(body).expect(201);
    assert.equal(res.body.user.role, 'learner');
    assert.equal(res.body.user.guardianConsent, true);
    assert.ok(res.body.user.consentAt);
    assert.ok(sessionCookie(res, config));
    const dup = await request(app).post('/v1/auth/register').send(body).expect(409);
    assert.equal(dup.body.error.code, 'username_taken');
  });

  it('cannot be used to create an administrator', async () => {
    const { app, context } = await makeApp({ signedIn: false });
    await context.repos.settings.setMany({ registrationOpen: true });
    const res = await request(app).post('/v1/auth/register').send({ username: 'sneaky', password: GOOD, consent: true, role: 'admin' }).expect(201);
    assert.equal(res.body.user.role, 'learner');
  });
});

describe('administration', () => {
  it('is only available to administrators', async () => {
    const { app } = await makeApp();
    const res = await request(app).get('/v1/admin/users').expect(403);
    assert.equal(res.body.error.code, 'forbidden');
    const anon = await makeApp({ signedIn: false });
    await request(anon.app).get('/v1/admin/users').expect(401);
  });

  it('creates users with a one-time temporary passphrase they must change', async () => {
    const { app, context } = await makeApp({ role: 'admin' });
    const res = await request(app).post('/v1/admin/users').send({ username: 'Efua', displayName: 'Efua M.' }).expect(201);
    assert.equal(res.body.user.username, 'efua');
    assert.equal(res.body.user.mustChangePassword, true);
    assert.match(res.body.temporaryPassword, /^[a-z]+(-[a-z]+){3}-\d{2}$/);
    assert.ok([...res.body.temporaryPassword].length >= 15);
    const login = await request(app).post('/v1/auth/login').set('Cookie', '').send({ username: 'efua', password: res.body.temporaryPassword }).expect(200);
    assert.equal(login.body.user.mustChangePassword, true);
    const audit = await context.repos.audit.list({ limit: 10, offset: 0 });
    assert.ok(audit.entries.some((e) => e.action === 'admin.user_created' && e.target === 'efua'));
    assert.ok(audit.entries.every((e) => !JSON.stringify(e).includes(res.body.temporaryPassword)));
  });

  it('bulk-creates learners all-or-nothing', async () => {
    const { app } = await makeApp({ role: 'admin' });
    const bad = await request(app)
      .post('/v1/admin/users/bulk')
      .send({ users: [{ username: 'ok.one' }, { username: 'ok.one' }] })
      .expect(400);
    assert.match(bad.body.error.message, /duplicate/);
    let list = await request(app).get('/v1/admin/users').query({ role: 'learner' }).expect(200);
    assert.equal(list.body.total, 0);
    const res = await request(app)
      .post('/v1/admin/users/bulk')
      .send({ users: [{ username: 'jss1.ama', displayName: 'Ama' }, { username: 'jss1.kofi', displayName: 'Kofi' }] })
      .expect(201);
    assert.equal(res.body.created.length, 2);
    assert.ok(res.body.created.every((c) => c.temporaryPassword));
    list = await request(app).get('/v1/admin/users').query({ search: 'jss1', role: 'learner' }).expect(200);
    assert.equal(list.body.total, 2);
  });

  it('disables users (ending their sessions), resets passwords and protects the last admin', async () => {
    const { app, context, config, user: admin } = await makeApp({ role: 'admin' });
    const learner = await signIn(context, config, { username: 'pupil' });
    await request(app).get('/v1/auth/session').set('Cookie', learner.cookie).expect(200);
    await request(app).patch(`/v1/admin/users/${learner.user.id}`).send({ status: 'disabled' }).expect(200);
    assert.equal((await request(app).get('/v1/auth/session').set('Cookie', learner.cookie).expect(200)).body.user, null);

    const reset = await request(app).post(`/v1/admin/users/${learner.user.id}/reset-password`).expect(200);
    assert.ok(reset.body.temporaryPassword);

    const self = await request(app).patch(`/v1/admin/users/${admin.id}`).send({ status: 'disabled' }).expect(403);
    assert.equal(self.body.error.code, 'forbidden');
    const demote = await request(app).patch(`/v1/admin/users/${admin.id}`).send({ role: 'learner' }).expect(403);
    assert.equal(demote.body.error.code, 'forbidden');
    const del = await request(app).delete(`/v1/admin/users/${admin.id}`).expect(403);
    assert.equal(del.body.error.code, 'forbidden');

    // A second admin can't remove the only *active* admin either.
    const other = await signIn(context, config, { username: 'admin2', role: 'admin' });
    await request(app).patch(`/v1/admin/users/${other.user.id}`).send({ status: 'disabled' }).expect(200);
    const last = await request(app).patch(`/v1/admin/users/${admin.id}`).set('Cookie', other.cookie).send({ status: 'disabled' });
    assert.equal(last.status, 401); // other admin is disabled → signed out
    await request(app).get('/v1/admin/users/not-a-uuid').expect(404);
  });

  it('deletes a user with their data and anonymises the audit trail', async () => {
    const { app, context, config, db } = await makeApp({ role: 'admin' });
    const learner = await signIn(context, config, { username: 'gone' });
    await request(app).put('/v1/me/learning-state').set('Cookie', learner.cookie).send({ state: { game: { totalXp: 50 } } }).expect(200);
    await request(app).delete(`/v1/admin/users/${learner.user.id}`).expect(204);
    for (const table of ['users', 'sessions', 'learning_state', 'ai_usage']) {
      const col = table === 'users' ? 'id' : 'user_id';
      const { rows } = await db.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${col} = $1`, [learner.user.id]);
      assert.equal(rows[0].n, 0, `${table} row remains`);
    }
    const { rows } = await db.query(`SELECT count(*)::int AS n FROM audit_log WHERE target_username = 'gone' OR actor_username = 'gone'`);
    assert.equal(rows[0].n, 0);
  });

  it('updates settings with validation and records it', async () => {
    const { app } = await makeApp({ role: 'admin' });
    await request(app).patch('/v1/admin/settings').send({ aiDailyLimitPerUser: -1 }).expect(400);
    const res = await request(app).patch('/v1/admin/settings').send({ registrationOpen: true, aiDailyLimitPerUser: 5 }).expect(200);
    assert.equal(res.body.settings.registrationOpen, true);
    const status = await request(app).get('/v1/system/status').expect(200);
    assert.equal(status.body.registrationOpen, true);
    const audit = await request(app).get('/v1/admin/audit').query({ action: 'admin.settings_updated' }).expect(200);
    assert.equal(audit.body.total, 1);
    const stats = await request(app).get('/v1/admin/stats').expect(200);
    assert.equal(stats.body.users.admins, 1);
  });
});

describe('my account and privacy rights', () => {
  it('updates my profile and settings', async () => {
    const { app } = await makeApp();
    const res = await request(app).patch('/v1/me').send({ displayName: '  Ama\u0007 Owusu ', settings: { textSize: 'large', highContrast: true } }).expect(200);
    assert.equal(res.body.user.displayName, 'Ama Owusu');
    assert.deepEqual(res.body.user.settings, { textSize: 'large', highContrast: true });
    await request(app).patch('/v1/me').send({ settings: { textSize: 'huge' } }).expect(400);
  });

  it('lists my sessions and lets me sign out another device', async () => {
    const { app, context, config, user } = await makeApp();
    const token = 'second-device-session-token-0123456789';
    await context.repos.sessions.create({ token, userId: user.id, expiresAt: new Date(Date.now() + 3_600_000), userAgent: 'Phone' });
    const list = await request(app).get('/v1/me/sessions').expect(200);
    assert.equal(list.body.sessions.length, 2);
    const other = list.body.sessions.find((s) => !s.current);
    await request(app).delete(`/v1/me/sessions/${other.id}`).expect(204);
    assert.equal((await request(app).get('/v1/auth/session').set('Cookie', `${cookieName(config)}=${token}`).expect(200)).body.user, null);
    await request(app).delete('/v1/me/sessions/zzzz').expect(404);
  });

  it('exports all my data as a download', async () => {
    const { app } = await makeApp();
    await request(app).put('/v1/me/learning-state').send({ state: { game: { totalXp: 12 } } }).expect(200);
    const res = await request(app).get('/v1/me/export').expect(200);
    assert.match(res.headers['content-disposition'], /attachment; filename="biomate-data-learner1.json"/);
    assert.equal(res.body.profile.username, 'learner1');
    assert.equal(res.body.learningState.game.totalXp, 12);
    assert.ok(Array.isArray(res.body.sessions));
    assert.equal(JSON.stringify(res.body).includes('password'), false);
  });

  it('deletes my account only with my password', async () => {
    const { app, context, config } = await makeApp({ signedIn: false });
    await userWithPassword(context, { username: 'leaving' });
    const login = await request(app).post('/v1/auth/login').send({ username: 'leaving', password: GOOD });
    const cookie = sessionCookie(login, config);
    await request(app).post('/v1/me/delete').set('Cookie', cookie).send({ password: 'wrong wrong wrong' }).expect(400);
    await request(app).post('/v1/me/delete').set('Cookie', cookie).send({ password: GOOD }).expect(204);
    assert.equal(await context.repos.users.findByUsername('leaving'), null);
  });
});

describe('learning-state sync', () => {
  it('merges devices and rejects malformed state', async () => {
    const { app } = await makeApp();
    const deviceA = {
      progress: [{ topicId: 'dna', lastScore: 60, averageScore: 60, attempts: 1, lastStudied: 1000, confidence: 'Low', mastery: 'Developing' }],
      trials: [{ uid: 'a1', labId: 'enzyme', labTitle: 'Enzyme', setup: 's', resultPercent: 50, limitingFactor: '', createdAt: 5 }],
      game: { totalXp: 30, badges: { first_trial: 9 } },
    };
    const deviceB = {
      progress: [{ topicId: 'dna', lastScore: 90, averageScore: 75, attempts: 2, lastStudied: 2000, confidence: 'Medium', mastery: 'Developing' }],
      trials: [{ uid: 'b1', labId: 'enzyme', labTitle: 'Enzyme', setup: 't', resultPercent: 70, limitingFactor: '', createdAt: 6 }],
      game: { totalXp: 20, badges: { perfect_score: 3 } },
      tombstones: ['a1'],
    };
    await request(app).put('/v1/me/learning-state').send({ state: deviceA }).expect(200);
    const res = await request(app).put('/v1/me/learning-state').send({ state: deviceB }).expect(200);
    const s = res.body.state;
    assert.equal(s.progress[0].lastScore, 90);
    assert.deepEqual(s.trials.map((t) => t.uid), ['b1']); // a1 deleted on device B
    assert.equal(s.game.totalXp, 30);
    assert.deepEqual(Object.keys(s.game.badges), ['first_trial', 'perfect_score']);
    const bad = await request(app).put('/v1/me/learning-state').send({ state: { progress: [{ topicId: 'x', lastScore: 500 }] } }).expect(400);
    assert.match(bad.body.error.message, /progress\[0\]/);
  });
});

describe('per-user AI quota and CSRF defence', () => {
  it('enforces the per-user daily AI limit set by the admin', async () => {
    const { app, context } = await makeApp();
    await context.repos.settings.setMany({ aiDailyLimitPerUser: 1 });
    await request(app).post('/v1/tutor').send({ question: 'one' }).expect(200);
    const res = await request(app).post('/v1/tutor').send({ question: 'two' }).expect(429);
    assert.match(res.body.error.message, /today's 1 AI requests/);
  });

  it('blocks cross-site and non-JSON state-changing requests', async () => {
    const { app } = await makeApp();
    await request(app).patch('/v1/me').set('Origin', 'https://evil.example').send({ displayName: 'x' }).expect(403);
    await request(app).patch('/v1/me').set('Sec-Fetch-Site', 'cross-site').send({ displayName: 'x' }).expect(403);
    await request(app).patch('/v1/me').set('Content-Type', 'text/plain').send('displayName=x').expect(415);
    await request(app).patch('/v1/me').set('Origin', 'http://127.0.0.1').set('Host', '127.0.0.1').send({ displayName: 'Fine' }).expect(200);
  });
});
