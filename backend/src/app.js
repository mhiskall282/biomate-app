import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ApiError } from './errors.js';
import { csrfGuard, loadSession } from './http/middleware.js';
import { createAuditRepo, createAiUsageRepo, createLearningRepo, createSettingsRepo } from './repositories/misc.js';
import { createIntegrationsRepo, createRolesRepo } from './repositories/roles.js';
import { createSessionsRepo } from './repositories/sessions.js';
import { createUsersRepo } from './repositories/users.js';
import { createV1Router } from './routes/v1/index.js';
import { createAccountsService } from './services/accounts.js';
import { createAuthService } from './services/auth.js';
import { createIntegrationsService } from './services/integrations.js';
import { createRolesService } from './services/roles.js';
import { createSecretBox, parseKey } from './security/secretBox.js';

/**
 * Wires repositories (data access) and services (business rules) for one database.
 * `encryptionKey` (32 bytes) enables storing API keys from the dashboard; it defaults to SETTINGS_ENCRYPTION_KEY.
 */
export function createContext({ db, config, fetchImpl = fetch, encryptionKey = parseKey(config.settingsEncryptionKeyText), log = console }) {
  const repos = {
    users: createUsersRepo(db),
    sessions: createSessionsRepo(db),
    audit: createAuditRepo(db),
    settings: createSettingsRepo(db),
    learning: createLearningRepo(db),
    aiUsage: createAiUsageRepo(db),
    roles: createRolesRepo(db),
    integrations: createIntegrationsRepo(db),
  };
  const authService = createAuthService({ repos, config, fetchImpl });
  const accountsService = createAccountsService({ db, repos, authService });
  const rolesService = createRolesService({ db, repos });
  const integrations = createIntegrationsService({
    config,
    repos,
    secretBox: encryptionKey ? createSecretBox(encryptionKey) : null,
    fetchImpl,
    log,
  });
  /** Loads database-held state (default roles, dashboard API keys). Call once after opening the database. */
  async function init() {
    await rolesService.seedDefaults();
    await integrations.reload();
  }
  return { repos, authService, accountsService, rolesService, integrations, init };
}

const baseCsp = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", 'data:', 'blob:', 'https://i.ytimg.com'],
  fontSrc: ["'self'", 'data:'],
  connectSrc: ["'self'"],
  frameSrc: ["'self'"],
  frameAncestors: ["'self'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  workerSrc: ["'self'"],
  manifestSrc: ["'self'"],
};

// The bundled HTML labs predate the PWA and use inline scripts/handlers, so only
// /sims/* (the HTML lab simulations) may run inline script. They load nothing from other origins.
/**
 * `upgrade-insecure-requests` only when the site is served over HTTPS: Safari/WebKit applies it even to
 * http://localhost and LAN addresses, which would break a school server running on plain HTTP.
 */
function makeHelmets({ https }) {
  const csp = { ...baseCsp, upgradeInsecureRequests: https ? [] : null };
  return {
    app: helmet({ contentSecurityPolicy: { directives: csp } }),
    labs: helmet({
      contentSecurityPolicy: {
        directives: { ...csp, scriptSrc: ["'self'", "'unsafe-inline'"], scriptSrcAttr: ["'unsafe-inline'"] },
      },
    }),
  };
}

/** `providers` overrides the dashboard/environment-configured providers (tests inject stubs). */
export function createApp({ config, providers: injected, db, context = createContext({ db, config }), log = console }) {
  const { repos, authService, accountsService, rolesService, integrations } = context;
  const providers = injected ?? integrations.providers;
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  app.use((req, res, next) => {
    req.id = crypto.randomUUID();
    const started = Date.now();
    res.on('finish', () => {
      if (req.path === '/health') return;
      log.info(
        JSON.stringify({ level: 'info', id: req.id, method: req.method, path: req.originalUrl.split('?')[0], status: res.statusCode, ms: Date.now() - started }),
      );
    });
    next();
  });

  const helmets = makeHelmets({ https: config.cookieSecure });
  app.use((req, res, next) => (req.path.startsWith('/sims/') ? helmets.labs(req, res, next) : helmets.app(req, res, next)));

  // Liveness + readiness: also proves the database answers.
  app.get('/health', async (_req, res) => {
    let database = 'ok';
    try {
      await db.query('SELECT 1');
    } catch {
      database = 'unavailable';
    }
    res.status(database === 'ok' ? 200 : 503).json({
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      features: { ai: providers.openai.configured, translate: providers.khaya.configured, videos: providers.youtube.configured },
    });
  });

  app.use(cookieParser());
  app.use('/v1', csrfGuard({ config }));
  app.use('/v1/identify', express.json({ limit: '3mb' }));
  app.use('/v1', express.json({ limit: '64kb' }));
  app.use('/v1', loadSession({ config, authService }));
  app.use('/v1', createV1Router({ config, providers, repos, authService, accountsService, rolesService, integrations }));

  if (config.webDistDir && fs.existsSync(path.join(config.webDistDir, 'index.html'))) {
    const dist = config.webDistDir;
    app.use(
      express.static(dist, {
        index: false,
        setHeaders(res, filePath) {
          const name = path.basename(filePath);
          if (name === 'sw.js' || name === 'index.html' || name.endsWith('.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get('*', (req, res, next) => {
      if (req.path.includes('.')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  app.use((_req, _res, next) => next(new ApiError(404, 'not_found', 'Not found.')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    let status = 500;
    let code = 'internal';
    let message = 'Something went wrong. Please try again.';
    if (err instanceof ApiError) {
      ({ status, code, message } = err);
    } else if (err?.type === 'entity.too.large') {
      status = 413;
      code = 'payload_too_large';
      message = 'That request is too large.';
    } else if (err?.type === 'entity.parse.failed') {
      status = 400;
      code = 'bad_request';
      message = 'Request body must be valid JSON.';
    } else {
      log.error(JSON.stringify({ level: 'error', id: req.id, msg: 'unhandled error', error: err?.name, detail: err?.message }));
    }
    res.status(status).json({ error: { code, message, ...(err?.details ? { details: err.details } : {}) } });
  });

  return app;
}
