import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { ApiError } from './errors.js';
import { createV1Router } from './routes/v1.js';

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
const appHelmet = helmet({ contentSecurityPolicy: { directives: baseCsp } });
const labsHelmet = helmet({
  contentSecurityPolicy: {
    directives: { ...baseCsp, scriptSrc: ["'self'", "'unsafe-inline'"], scriptSrcAttr: ["'unsafe-inline'"] },
  },
});

/** Caps total AI requests per UTC day across all clients (cost ceiling). */
function dailyCap(limit, now = () => new Date()) {
  let day = '';
  let count = 0;
  return (_req, res, next) => {
    const today = now().toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      count = 0;
    }
    if (count >= limit) {
      return next(new ApiError(429, 'daily_limit', 'BioMate has reached today\'s AI usage limit. Please try again tomorrow.'));
    }
    count++;
    // Refund requests that never reached a provider (validation errors, not configured).
    res.on('finish', () => {
      const s = res.statusCode;
      if (day === today && ((s >= 400 && s < 500 && s !== 429) || s === 503)) count = Math.max(0, count - 1);
    });
    next();
  };
}

export function createApp({ config, providers, log = console }) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  app.use((req, res, next) => {
    req.id = crypto.randomUUID();
    const started = Date.now();
    res.on('finish', () => {
      if (req.path === '/health') return;
      log.info(
        JSON.stringify({ level: 'info', id: req.id, method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - started }),
      );
    });
    next();
  });

  app.use((req, res, next) => (req.path.startsWith('/sims/') ? labsHelmet(req, res, next) : appHelmet(req, res, next)));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      features: { ai: providers.openai.configured, translate: providers.khaya.configured, videos: providers.youtube.configured },
    });
  });

  const aiRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.aiRequestsPer15MinPerIp,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'rate_limited', 'You are asking very quickly. Please wait a few minutes and try again.')),
  });
  const aiGuard = [aiRateLimit, dailyCap(config.dailyAiRequestLimit)];
  const videoGuard = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.videoRequestsPer15MinPerIp,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ApiError(429, 'rate_limited', 'Too many video searches. Please wait a few minutes.')),
  });

  app.use('/v1/identify', express.json({ limit: '3mb' }));
  app.use('/v1', express.json({ limit: '64kb' }));
  app.use('/v1', createV1Router({ providers, aiGuard, videoGuard }));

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
    res.status(status).json({ error: { code, message } });
  });

  return app;
}
