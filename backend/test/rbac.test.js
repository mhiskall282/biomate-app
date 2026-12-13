// Roles, granular permissions, privilege-escalation guards (ADR-0010) and dashboard-managed
// provider integrations with encrypted keys (ADR-0011), end to end over HTTP.
import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { createSecretBox, parseKey, resolveEncryptionKey } from '../src/security/secretBox.js';
import { ALL_PERMISSIONS, normalisePermissions, permissionsForRole } from '../src/services/permissions.js';
import { closeTestDb, makeApp, signIn, TEST_ENCRYPTION_KEY_HEX } from './helpers.js';

after(closeTestDb);

const as = (app, cookie) => ({
  get: (url) => request(app).get(url).set('Cookie', cookie),
  post: (url) => request(app).post(url).set('Cookie', cookie),
  patch: (url) => request(app).patch(url).set('Cookie', cookie),
  delete: (url) => request(app).delete(url).set('Cookie', cookie),
});

describe('permission model', () => {
  it('super administrators hold every permission; learners none; implied permissions are added', () => {
    assert.deepEqual(permissionsForRole('admin', []), ALL_PERMISSIONS);
    assert.deepEqual(permissionsForRole('learner', ['users.view']), []);
    assert.deepEqual(normalisePermissions(['users.delete', 'nonsense', 'users.delete']), ['users.view', 'users.delete']);
  });

  it('seeds the starter roles once, with users counted per role', async () => {
    const { app } = await makeApp({ role: 'admin' });
    const res = await request(app).get('/v1/admin/roles').expect(200);
    const ids = res.body.roles.map((r) => r.id);
    for (const id of ['admin', 'learner', 'administrator', 'account_manager', 'support', 'auditor']) assert.ok(ids.includes(id), id);
    const admin = res.body.roles.find((r) => r.id === 'admin');
    assert.equal(admin.system, true);
    assert.equal(admin.userCount, 1);
    assert.deepEqual(admin.permissions, ALL_PERMISSIONS);
    const groups = (await request(app).get('/v1/admin/permissions').expect(200)).body.groups;
    assert.ok(groups.some((g) => g.id === 'integrations'));
  });

  it('exposes permissions on the signed-in user and gives staff the short session', async () => {
    const { app, context, config } = await makeApp({ signedIn: false });
    const { cookie } = await signIn(context, config, { username: 'audrey', role: 'auditor' });
    const me = (await as(app, cookie).get('/v1/me').expect(200)).body.user;
    assert.equal(me.roleName, 'Auditor');
    assert.equal(me.isStaff, true);
    assert.deepEqual(me.permissions, ['dashboard.view', 'users.view', 'audit.view']);
  });
});

describe('dashboards are gated by permission', () => {
  it('learners cannot reach any admin route', async () => {
    const { app } = await makeApp();
    for (const url of ['/v1/admin/stats', '/v1/admin/users', '/v1/admin/roles', '/v1/admin/integrations']) {
      const res = await request(app).get(url).expect(403);
      assert.equal(res.body.error.code, 'forbidden');
    }
  });

  it('an auditor sees users, the overview and the audit log, but cannot change anything', async () => {
    const { app } = await makeApp({ role: 'auditor' });
    await request(app).get('/v1/admin/stats').expect(200);
    await request(app).get('/v1/admin/users').expect(200);
    await request(app).get('/v1/admin/audit').expect(200);
    await request(app).get('/v1/admin/settings').expect(403);
    await request(app).get('/v1/admin/integrations').expect(403);
    await request(app).post('/v1/admin/users').send({ username: 'kofi' }).expect(403);
    await request(app).post('/v1/admin/roles').send({ name: 'Mine', permissions: [] }).expect(403);
  });

  it('an account manager creates learners but not staff, and cannot touch administrators', async () => {
    const { app, context, config } = await makeApp({ role: 'account_manager' });
    const created = await request(app).post('/v1/admin/users').send({ username: 'efua' }).expect(201);
    assert.equal(created.body.user.role, 'learner');
    assert.ok(created.body.temporaryPassword);
    const staff = await request(app).post('/v1/admin/users').send({ username: 'boss2', role: 'support' }).expect(403);
    assert.match(staff.body.error.message, /role/i);
    const admin = (await signIn(context, config, { username: 'root', role: 'admin' })).user;
    await request(app).post(`/v1/admin/users/${admin.id}/reset-password`).expect(403);
    await request(app).patch(`/v1/admin/users/${admin.id}`).send({ status: 'disabled' }).expect(403);
    // users.delete is not in this role.
    await request(app).delete(`/v1/admin/users/${created.body.user.id}`).expect(403);
  });

  it('support resets passwords but cannot rename users', async () => {
    const { app, context, config } = await makeApp({ role: 'support' });
    const learner = (await signIn(context, config, { username: 'yaw' })).user;
    await request(app).post(`/v1/admin/users/${learner.id}/reset-password`).expect(200);
    await request(app).patch(`/v1/admin/users/${learner.id}`).send({ displayName: 'Changed' }).expect(403);
  });
});

describe('role management and escalation guards', () => {
  it('a super administrator creates a custom role by ticking permissions, assigns it, edits it and deletes it', async () => {
    const { app, context, config } = await makeApp({ role: 'admin' });
    const created = await request(app)
      .post('/v1/admin/roles')
      .send({ name: 'Class teacher', description: 'Looks after one class', permissions: ['users.passwords', 'dashboard.view'] })
      .expect(201);
    const role = created.body.role;
    assert.equal(role.id, 'class_teacher');
    assert.deepEqual(role.permissions, ['dashboard.view', 'users.view', 'users.passwords']); // users.view implied
    await request(app).post('/v1/admin/roles').send({ name: 'class teacher', permissions: [] }).expect(409);

    const teacher = (await request(app).post('/v1/admin/users').send({ username: 'mrs.owusu', role: 'class_teacher' }).expect(201)).body.user;
    assert.equal(teacher.roleName, 'Class teacher');

    // Edits apply to signed-in members immediately.
    const { cookie } = await signIn(context, config, { username: 'mr.addo', role: 'class_teacher' });
    await as(app, cookie).get('/v1/admin/audit').expect(403);
    await request(app).patch(`/v1/admin/roles/${role.id}`).send({ permissions: [...role.permissions, 'audit.view'] }).expect(200);
    await as(app, cookie).get('/v1/admin/audit').expect(200);

    const inUse = await request(app).delete(`/v1/admin/roles/${role.id}`).expect(409);
    assert.equal(inUse.body.error.code, 'role_in_use');
    await context.repos.users.update(teacher.id, { role: 'learner' });
    const addo = await context.repos.users.findByUsername('mr.addo');
    await context.repos.users.update(addo.id, { role: 'learner' });
    await request(app).delete(`/v1/admin/roles/${role.id}`).expect(204);
    const audit = (await request(app).get('/v1/admin/audit').expect(200)).body.entries.map((e) => e.action);
    for (const a of ['admin.role_created', 'admin.role_updated', 'admin.role_deleted']) assert.ok(audit.includes(a), a);
  });

  it('built-in roles cannot be edited or deleted', async () => {
    const { app } = await makeApp({ role: 'admin' });
    await request(app).patch('/v1/admin/roles/admin').send({ name: 'Boss' }).expect(403);
    await request(app).patch('/v1/admin/roles/learner').send({ permissions: ['users.view'] }).expect(403);
    await request(app).delete('/v1/admin/roles/learner').expect(403);
  });

  it('nobody can grant permissions they lack, edit their own role, or reach super administrator', async () => {
    const { app, context, config } = await makeApp({ role: 'admin' });
    // A role manager without integrations.manage.
    await request(app)
      .post('/v1/admin/roles')
      .send({ name: 'People lead', permissions: ['roles.manage', 'users.create', 'users.assign_roles', 'dashboard.view'] })
      .expect(201);
    const { cookie, user: lead } = await signIn(context, config, { username: 'lead', role: 'people_lead' });
    const lc = as(app, cookie);

    const grab = await lc.post('/v1/admin/roles').send({ name: 'Keys', permissions: ['integrations.manage'] }).expect(403);
    assert.match(grab.body.error.message, /permissions that you have/);
    await lc.patch('/v1/admin/roles/people_lead').send({ permissions: ['integrations.manage'] }).expect(403); // own role
    await lc.patch('/v1/admin/roles/administrator').send({ name: 'x' }).expect(403); // superior role
    await lc.post('/v1/admin/users').send({ username: 'sneaky', role: 'admin' }).expect(403);
    await lc.post('/v1/admin/users').send({ username: 'sneaky', role: 'administrator' }).expect(403);
    await lc.patch(`/v1/admin/users/${lead.id}`).send({ role: 'administrator' }).expect(403);

    // Within their own permissions they may create and assign.
    await lc.post('/v1/admin/roles').send({ name: 'Helper', permissions: ['users.create'] }).expect(201);
    const helper = await lc.post('/v1/admin/users').send({ username: 'helper1', role: 'helper' }).expect(201);
    assert.equal(helper.body.user.role, 'helper');
    const assignable = (await lc.get('/v1/admin/roles').expect(200)).body.assignable;
    assert.ok(assignable.includes('helper') && assignable.includes('learner'));
    assert.ok(!assignable.includes('admin') && !assignable.includes('administrator'));
  });

  it('super administrators can demote another super administrator but not themselves', async () => {
    const { app, user: admin, context, config } = await makeApp({ role: 'admin' });
    const other = (await signIn(context, config, { username: 'admin2', role: 'admin' })).user;
    await request(app).patch(`/v1/admin/users/${other.id}`).send({ role: 'administrator' }).expect(200);
    const res = await request(app).patch(`/v1/admin/users/${admin.id}`).send({ role: 'administrator' }).expect(403);
    assert.match(res.body.error.message, /own role/);
  });
});

describe('integrations: API keys managed from the dashboard', () => {
  const okFetch = (log) => async (url, init) => {
    log.push({ url: String(url), auth: init?.headers?.Authorization ?? null });
    return new Response(JSON.stringify({ choices: [{ message: { content: 'OK' } }], items: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  it('stores a key encrypted, never returns it, uses it at once and falls back to the environment', async () => {
    const calls = [];
    const { app, context, config, db } = await makeApp({ role: 'admin', realProviders: true, fetchImpl: okFetch(calls), env: { OPENAI_API_KEY: 'env-key-123456' } });
    let list = (await request(app).get('/v1/admin/integrations').expect(200)).body;
    assert.equal(list.encryptionAvailable, true);
    let openai = list.integrations.find((i) => i.provider === 'openai');
    assert.equal(openai.keySource, 'environment');
    assert.equal(openai.configured, true);

    const secret = 'fake-test-dashboard-key-abcd1234';
    const saved = (await request(app).patch('/v1/admin/integrations/openai').send({ apiKey: secret, model: 'gpt-6-luna' }).expect(200)).body.integration;
    assert.equal(saved.keySource, 'dashboard');
    assert.equal(saved.dashboardKey.last4, '1234');
    assert.equal(JSON.stringify(saved).includes(secret), false);
    const { rows } = await db.query("SELECT secret_ciphertext FROM integrations WHERE provider = 'openai'");
    assert.ok(rows[0].secret_ciphertext.startsWith('v1:'));
    assert.equal(rows[0].secret_ciphertext.includes(secret), false);

    // The live provider now uses the dashboard key.
    const { cookie } = await signIn(context, config, { username: 'pupil' });
    await request(app).post('/v1/tutor').set('Cookie', cookie).send({ question: 'What is osmosis?' }).expect(200);
    assert.ok(calls.some((c) => c.auth === `Bearer ${secret}`));

    // The audit log records the change but never the key.
    const audit = (await request(app).get('/v1/admin/audit').expect(200)).body.entries;
    assert.ok(audit.some((e) => e.action === 'admin.integration_updated'));
    assert.equal(JSON.stringify(audit).includes(secret), false);

    // Removing the dashboard key falls back to the environment key.
    openai = (await request(app).delete('/v1/admin/integrations/openai/key').expect(200)).body.integration;
    assert.equal(openai.keySource, 'environment');
    list = (await request(app).get('/v1/admin/integrations').expect(200)).body;
    assert.equal(list.integrations.find((i) => i.provider === 'openai').dashboardKey, null);
  });

  it('switching a service off makes its features report "not configured"; switching on restores them', async () => {
    const { app, context, config } = await makeApp({ role: 'admin', realProviders: true, fetchImpl: okFetch([]) });
    await request(app).patch('/v1/admin/integrations/khaya').send({ apiKey: 'khaya-key-0000aaaa' }).expect(200);
    const { cookie } = await signIn(context, config, { username: 'pupil' });
    await request(app).post('/v1/translate').set('Cookie', cookie).send({ text: 'cell', language: 'tw' }).expect(502); // stub returns no text
    await request(app).patch('/v1/admin/integrations/khaya').send({ enabled: false }).expect(200);
    const off = await request(app).post('/v1/translate').set('Cookie', cookie).send({ text: 'cell', language: 'tw' }).expect(503);
    assert.equal(off.body.error.code, 'translation_not_configured');
    const status = (await request(app).get('/v1/system/status').expect(200)).body;
    assert.equal(status.features.translate, false);
    await request(app).patch('/v1/admin/integrations/khaya').send({ enabled: true }).expect(200);
    assert.equal((await request(app).get('/v1/system/status').expect(200)).body.features.translate, true);
  });

  it('validates input and refuses to store keys without an encryption key', async () => {
    const { app } = await makeApp({ role: 'admin', realProviders: true, fetchImpl: okFetch([]), env: { SETTINGS_ENCRYPTION_KEY: '' } });
    await request(app).patch('/v1/admin/integrations/nope').send({ enabled: true }).expect(404);
    const refused = await request(app).patch('/v1/admin/integrations/openai').send({ apiKey: 'sk-something-long' }).expect(503);
    assert.equal(refused.body.error.code, 'encryption_not_configured');
    await request(app).patch('/v1/admin/integrations/openai').send({ enabled: 'yes' }).expect(400);
    await request(app).patch('/v1/admin/integrations/youtube').send({ model: 'x' }).expect(400);
  });

  it('"Test connection" reports a working key, a rejected key, no credit and an unreachable service', async () => {
    let next;
    const fetchImpl = async () => {
      if (next === 'down') throw new TypeError('fetch failed');
      return new Response(JSON.stringify(next.body ?? {}), { status: next.status, headers: { 'content-type': 'application/json' } });
    };
    const { app } = await makeApp({ role: 'admin', realProviders: true, fetchImpl });
    const test = async (provider, body = {}) => (await request(app).post(`/v1/admin/integrations/${provider}/test`).send(body).expect(200)).body.result;

    assert.equal((await test('openai')).code, 'not_configured');
    await request(app).patch('/v1/admin/integrations/openai').send({ apiKey: 'sk-test-key-0000' }).expect(200);
    next = { status: 200, body: { choices: [{ message: { content: 'OK' } }] } };
    assert.equal((await test('openai')).ok, true);
    next = { status: 401, body: { error: { code: 'invalid_api_key' } } };
    assert.equal((await test('openai')).code, 'invalid_key');
    next = { status: 429, body: { error: { code: 'credit_balance_exhausted' } } };
    assert.equal((await test('openai')).code, 'out_of_credit');
    next = 'down';
    assert.equal((await test('openai')).code, 'unreachable');

    next = { status: 402, body: {} };
    assert.equal((await test('khaya', { apiKey: 'candidate-khaya-key' })).code, 'out_of_credit');
    next = { status: 403, body: { error: { errors: [{ reason: 'accessNotConfigured' }] } } };
    assert.equal((await test('youtube', { apiKey: 'candidate-yt-key' })).code, 'api_not_enabled');
    next = { status: 400, body: { error: { errors: [{ reason: 'keyInvalid' }] } } };
    assert.equal((await test('youtube', { apiKey: 'candidate-yt-key' })).code, 'invalid_key');
  });

  it('only holders of integrations.manage can see or change keys', async () => {
    const { app } = await makeApp({ role: 'administrator', realProviders: true, fetchImpl: okFetch([]) });
    await request(app).get('/v1/admin/integrations').expect(403);
    await request(app).patch('/v1/admin/integrations/openai').send({ apiKey: 'sk-something-long' }).expect(403);
  });
});

describe('secret box', () => {
  it('round-trips, binds the provider name and rejects tampering', () => {
    const box = createSecretBox(parseKey(TEST_ENCRYPTION_KEY_HEX));
    const sealed = box.encrypt('my-secret', 'openai');
    assert.equal(box.decrypt(sealed, 'openai'), 'my-secret');
    assert.throws(() => box.decrypt(sealed, 'khaya'));
    const parts = sealed.split(':');
    parts[3] = Buffer.from('tampered').toString('base64');
    assert.throws(() => box.decrypt(parts.join(':'), 'openai'));
    assert.equal(parseKey('too-short'), null);
  });

  it('requires SETTINGS_ENCRYPTION_KEY in production and with an external database', () => {
    assert.equal(resolveEncryptionKey({ production: true, databaseUrl: '', dataDir: '/x', settingsEncryptionKeyText: '' }).key, null);
    assert.equal(resolveEncryptionKey({ production: false, databaseUrl: 'postgres://x', dataDir: '', settingsEncryptionKeyText: '' }).key, null);
    assert.equal(resolveEncryptionKey({ production: false, databaseUrl: '', dataDir: '', settingsEncryptionKeyText: '' }).source, 'ephemeral');
    assert.throws(() => resolveEncryptionKey({ settingsEncryptionKeyText: 'bad' }));
  });
});
