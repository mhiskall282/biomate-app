import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, createContext } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { createKhaya } from './providers/khaya.js';
import { createOpenAI } from './providers/openai.js';
import { createYouTube } from './providers/youtube.js';
import { createMaintenance } from './services/maintenance.js';

const log = (level, msg, extra = {}) => console[level === 'error' ? 'error' : 'log'](JSON.stringify({ level, msg, ...extra }));

const config = loadConfig();
if (!config.webDistDir) {
  config.webDistDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
}
if (config.production && !config.cookieSecure) throw new Error('Secure cookies are required in production.');

const db = await openDatabase({ databaseUrl: config.databaseUrl, dataDir: config.dataDir });
log('info', 'database ready', { driver: db.kind, location: db.kind === 'pg' ? 'DATABASE_URL' : config.dataDir || 'memory' });

const providers = {
  openai: createOpenAI({ apiKey: config.openaiApiKey, model: config.openaiModel }),
  khaya: createKhaya({ apiKey: config.khayaApiKey, baseUrl: config.khayaBaseUrl }),
  youtube: createYouTube({ apiKey: config.youtubeApiKey }),
};
for (const [name, p] of Object.entries(providers)) {
  if (!p.configured) log('warn', `${name} provider not configured; its features will return 503`);
}

const context = createContext({ db, config });
if ((await context.repos.users.countActiveAdmins()) === 0) {
  // Optional first-run bootstrap for containers/CI. Applies only while no admin exists; the password
  // must meet the policy and must be changed at first sign-in. Remove the variables afterwards.
  const bootUser = process.env.BOOTSTRAP_ADMIN_USERNAME?.trim();
  const bootPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (bootUser && bootPassword) {
    const { normaliseUsername } = await import('./services/auth.js');
    const { hashPassword, passwordProblem } = await import('./services/passwords.js');
    const username = normaliseUsername(bootUser);
    const problem = passwordProblem(bootPassword, { username });
    if (problem) throw new Error(`BOOTSTRAP_ADMIN_PASSWORD rejected: ${problem}`);
    const existing = await context.repos.users.findByUsername(username);
    if (!existing) {
      const user = await context.repos.users.create(null, {
        username,
        displayName: username,
        role: 'admin',
        passwordHash: await hashPassword(bootPassword),
        mustChangePassword: true,
      });
      await context.repos.audit.record({ actor: null, action: 'cli.admin_created', target: user, details: { via: 'bootstrap' } });
      log('warn', 'bootstrap administrator created from environment; remove BOOTSTRAP_ADMIN_* now', { username });
    }
  } else {
    log('warn', 'no administrator exists yet; create one with: npm run create-admin -- <username>');
  }
}

const { warmDummyHash } = await import('./services/passwords.js');
await warmDummyHash();

const maintenance = createMaintenance({ repos: context.repos, config, log: { info: console.log, error: console.error } });
maintenance.start();

const server = createApp({ config, providers, db, context }).listen(config.port, () => {
  log('info', 'BioMate server listening', { port: config.port });
});

// Graceful shutdown: stop accepting connections, finish in-flight requests, close the database.
let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  log('info', 'shutting down', { signal });
  maintenance.stop();
  server.close(async () => {
    await db.close().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
