import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, createContext } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { resolveEncryptionKey } from './security/secretBox.js';
import { createMaintenance } from './services/maintenance.js';

const log = (level, msg, extra = {}) => console[level === 'error' ? 'error' : 'log'](JSON.stringify({ level, msg, ...extra }));

const config = loadConfig();
if (!config.webDistDir) {
  config.webDistDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
}
if (config.production && !config.cookieSecure) throw new Error('Secure cookies are required in production.');

const db = await openDatabase({ databaseUrl: config.databaseUrl, dataDir: config.dataDir });
log('info', 'database ready', { driver: db.kind, location: db.kind === 'pg' ? 'DATABASE_URL' : config.dataDir || 'memory' });

const encryption = resolveEncryptionKey(config);
if (encryption.warning) log('warn', encryption.warning);
log('info', 'API key encryption', { source: encryption.source });

const context = createContext({ db, config, encryptionKey: encryption.key });
await context.init();
const providers = context.integrations.providers;
for (const name of ['openai', 'khaya', 'youtube']) {
  if (!providers[name].configured) log('warn', `${name} is not configured; add its API key in Admin → Integrations (or the environment)`);
}
// Other server processes may change keys in the shared database; pick their changes up every minute.
const reloadTimer = setInterval(() => context.integrations.reload().catch(() => {}), 60_000);
reloadTimer.unref();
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

const server = createApp({ config, db, context }).listen(config.port, () => {
  log('info', 'BioMate server listening', { port: config.port });
});

// Graceful shutdown: stop accepting connections, finish in-flight requests, close the database.
let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  log('info', 'shutting down', { signal });
  maintenance.stop();
  clearInterval(reloadTimer);
  server.close(async () => {
    await db.close().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
