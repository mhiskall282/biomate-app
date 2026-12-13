// API version 1. Breaking changes go in a new /v2 router; v1 stays until clients move.
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { ApiError } from '../../errors.js';
import { aiQuota, asyncRoute, requirePasswordCurrent, requireUser } from '../../http/middleware.js';
import { createAdminRouter, createAuthRouter, createMeRouter } from './accounts.js';
import { createAiRouter, LANGUAGES } from './ai.js';

export const API_VERSION = '1.2.0';

export function createV1Router({ config, providers, repos, authService, accountsService, rolesService, integrations }) {
  const router = express.Router();
  const limiter = (limit, message) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_req, _res, next) => next(new ApiError(429, 'rate_limited', message)),
    });

  // Public: what this server offers (used by the client before sign-in).
  router.get(
    '/system/status',
    asyncRoute(async (_req, res) => {
      const settings = await repos.settings.getAll();
      res.set('Cache-Control', 'no-store');
      res.json({
        apiVersion: API_VERSION,
        registrationOpen: settings.registrationOpen,
        features: { ai: providers.openai.configured, translate: providers.khaya.configured, videos: providers.youtube.configured },
        languages: LANGUAGES,
      });
    }),
  );

  router.use('/auth', createAuthRouter({ config, authService, repos }));
  router.use('/me', createMeRouter({ authService, accountsService }));
  router.use('/admin', createAdminRouter({ accountsService, rolesService, integrations }));

  const aiGuard = [
    requireUser,
    requirePasswordCurrent,
    limiter(config.aiRequestsPer15MinPerIp, 'You are asking very quickly. Please wait a few minutes and try again.'),
    aiQuota({ repos, config }),
  ];
  const videoGuard = limiter(config.videoRequestsPer15MinPerIp, 'Too many video searches. Please wait a few minutes.');
  router.use(createAiRouter({ providers, aiGuard, videoGuard }));

  router.use((_req, _res, next) => next(new ApiError(404, 'not_found', 'Unknown API route.')));
  return router;
}
