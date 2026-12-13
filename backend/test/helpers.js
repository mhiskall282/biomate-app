// Shared test helpers: stub providers, a shared in-memory PGlite database, signed-in sessions.
import { createApp, createContext } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/index.js';
import { cookieName } from '../src/http/middleware.js';

export const silent = { info() {}, error() {}, warn() {} };

export function stubProviders(overrides = {}) {
  const calls = { chat: [], chatJson: [], visionJson: [], translate: [], search: [] };
  const openai = {
    configured: true,
    isFlagged: async (text) => text.includes('FLAGGED'),
    chat: async (args) => (calls.chat.push(args), 'Osmosis is the movement of water...'),
    chatJson: async (args) => (
      calls.chatJson.push(args),
      {
        questions: [
          { type: 'mcq', prompt: 'Q1', options: ['a', 'b', 'c', 'd'], answerIndex: 1, explanation: 'e' },
          { type: 'true_false', prompt: 'Q2', options: ['True', 'False'], answerIndex: 9, explanation: 'bad index' },
        ],
      }
    ),
    visionJson: async (args) => (calls.visionJson.push(args), { isBiologicalSpecimen: true, commonName: 'Cocoa' }),
    ...overrides.openai,
  };
  const khaya = { configured: true, translate: async (t, l) => (calls.translate.push([t, l]), 'Akwaaba'), ...overrides.khaya };
  const youtube = {
    configured: true,
    search: async (q) => (calls.search.push(q), [{ videoId: 'x', title: 't', channel: 'c', thumbnail: '' }]),
    ...overrides.youtube,
  };
  return { providers: { openai, khaya, youtube }, calls };
}

// One in-memory PostgreSQL (PGlite) per test file; every await makeApp() starts from empty tables.
let sharedDb;
export async function testDb() {
  // TEST_DATABASE_URL runs the same tests against a real PostgreSQL server (CI job backend-postgres).
  sharedDb ??= await openDatabase({ databaseUrl: process.env.TEST_DATABASE_URL || undefined, dataDir: '' });
  await sharedDb.query('TRUNCATE users, sessions, learning_state, audit_log, app_settings, ai_usage, integrations RESTART IDENTITY CASCADE');
  // Roles: keep the two built-in roles; everything else is re-seeded by context.init().
  await sharedDb.query('DELETE FROM roles WHERE NOT system');
  return sharedDb;
}

// Test-only encryption key (64 hex characters); never use it outside tests.
export const TEST_ENCRYPTION_KEY_HEX = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
export const TEST_ENV = {
  DATA_DIR: '',
  PWNED_PASSWORD_CHECK: '0',
  AI_REQUESTS_PER_15_MIN_PER_IP: '100',
  DAILY_AI_REQUEST_LIMIT: '100',
  SETTINGS_ENCRYPTION_KEY: TEST_ENCRYPTION_KEY_HEX,
};

/** A user with a live session; returns the Cookie header value. */
export async function signIn(context, config, { username = 'learner1', role = 'learner', mustChangePassword = false } = {}) {
  const user = await context.repos.users.create(null, { username, displayName: username, role, passwordHash: 'scrypt$x$x$x$x$x', mustChangePassword });
  const token = `test-session-token-${username}-0123456789`;
  await context.repos.sessions.create({ token, userId: user.id, expiresAt: new Date(Date.now() + 3_600_000), userAgent: 'test' });
  return { user, cookie: `${cookieName(config)}=${token}` };
}

/**
 * Builds the app over a fresh database. By default requests carry a signed-in learner's cookie
 * (so AI routes are reachable); pass signedIn: false for anonymous requests.
 */
export async function makeApp({ overrides, env = {}, signedIn = true, role = 'learner', fetchImpl, realProviders = false } = {}) {
  const { providers, calls } = stubProviders(overrides);
  const config = loadConfig({ ...TEST_ENV, ...env });
  const db = await testDb();
  const context = createContext({ db, config, log: silent, ...(fetchImpl ? { fetchImpl } : {}) });
  await context.init();
  // realProviders: use the dashboard/environment-configured providers (with the given fetchImpl) instead of stubs.
  const raw = createApp({ config, providers: realProviders ? undefined : providers, db, context, log: silent });
  let session = null;
  if (signedIn) session = await signIn(context, config, { role, username: role === 'learner' ? 'learner1' : `${role.replace(/_/g, '')}1` });
  const app = (req, res) => {
    if (session && !req.headers.cookie) req.headers.cookie = session.cookie;
    raw(req, res);
  };
  return { app, calls, db, context, config, user: session?.user, cookie: session?.cookie };
}


/** Closes the shared test database; call from after() in each test file. */
export async function closeTestDb() {
  await sharedDb?.close();
  sharedDb = undefined;
}
