// /v1/auth, /v1/me and /v1/admin — thin HTTP adapters over the auth, accounts, roles and integrations services.
// Every admin route names the permission it needs (ADR-0010); services re-check ownership and escalation rules.
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { ApiError } from '../../errors.js';
import {
  asyncRoute,
  clearSessionCookie,
  requirePasswordCurrent,
  requirePermission,
  requireStaff,
  requireUser,
  setSessionCookie,
} from '../../http/middleware.js';

const noStore = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

export function createAuthRouter({ config, authService, repos }) {
  const router = express.Router();
  router.use(noStore);
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.authRequestsPer15MinPerIp,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ApiError(429, 'rate_limited', 'Too many attempts. Please wait 15 minutes and try again.')),
  });

  router.post(
    '/login',
    authLimit,
    asyncRoute(async (req, res) => {
      const { user, token, maxAgeMs } = await authService.login({
        username: req.body?.username,
        password: req.body?.password,
        userAgent: req.get('user-agent'),
      });
      setSessionCookie(res, config, token, maxAgeMs);
      res.json({ user });
    }),
  );

  router.post(
    '/register',
    authLimit,
    asyncRoute(async (req, res) => {
      const { user, token, maxAgeMs } = await authService.register({
        username: req.body?.username,
        password: req.body?.password,
        displayName: req.body?.displayName,
        consent: req.body?.consent,
        guardianConsent: req.body?.guardianConsent,
        userAgent: req.get('user-agent'),
      });
      setSessionCookie(res, config, token, maxAgeMs);
      res.status(201).json({ user });
    }),
  );

  router.post(
    '/logout',
    asyncRoute(async (req, res) => {
      if (req.user) await repos.audit.record({ actor: req.user, action: 'auth.logout', target: req.user });
      await authService.logout(req.sessionIdHash);
      clearSessionCookie(res, config);
      res.status(204).end();
    }),
  );

  // "Who am I?" — answers 200 with user null for guests, so a signed-out visit isn't an error.
  router.get('/session', (req, res) => res.json({ user: req.user ?? null }));

  return router;
}

export function createMeRouter({ authService, accountsService }) {
  const router = express.Router();
  router.use(noStore, requireUser);

  router.get('/', (req, res) => res.json({ user: req.user }));

  router.post(
    '/password',
    asyncRoute(async (req, res) => {
      await authService.changePassword({
        user: req.user,
        idHash: req.sessionIdHash,
        currentPassword: req.body?.currentPassword,
        newPassword: req.body?.newPassword,
      });
      res.status(204).end();
    }),
  );

  // Everything below requires a non-temporary password.
  router.use(requirePasswordCurrent);

  router.patch(
    '/',
    asyncRoute(async (req, res) => res.json({ user: await accountsService.updateProfile(req.user, req.body ?? {}) })),
  );

  router.get(
    '/sessions',
    asyncRoute(async (req, res) => res.json({ sessions: await accountsService.listSessions(req.user, req.sessionIdHash) })),
  );

  router.delete(
    '/sessions/:id',
    asyncRoute(async (req, res) => {
      await accountsService.revokeSession(req.user, req.params.id);
      res.status(204).end();
    }),
  );

  router.get(
    '/export',
    asyncRoute(async (req, res) => {
      const data = await accountsService.exportData(req.user);
      res.set('Content-Disposition', `attachment; filename="biomate-data-${req.user.username}.json"`);
      res.json(data);
    }),
  );

  router.post(
    '/delete',
    asyncRoute(async (req, res) => {
      await accountsService.deleteOwnAccount(req.user, req.body?.password);
      res.status(204).end();
    }),
  );

  router.put(
    '/learning-state',
    asyncRoute(async (req, res) => res.json({ state: await accountsService.sync(req.user, req.body?.state) })),
  );

  return router;
}

export function createAdminRouter({ accountsService, rolesService, integrations }) {
  const router = express.Router();
  router.use(noStore, requireStaff, requirePasswordCurrent);
  const can = requirePermission;
  const route = (fn) => asyncRoute(fn);

  // Catalogue and roles: every staff member may read them (the UI needs them to label people and options).
  router.get('/permissions', (_req, res) => res.json({ groups: rolesService.catalogue() }));
  router.get('/roles', route(async (req, res) => res.json({ roles: await rolesService.list(), assignable: (await rolesService.assignable(req.user)).map((r) => r.id) })));
  router.get('/roles/:id', route(async (req, res) => res.json({ role: await rolesService.get(req.params.id) })));
  router.post('/roles', can('roles.manage'), route(async (req, res) => res.status(201).json({ role: await rolesService.create(req.user, req.body) })));
  router.patch('/roles/:id', can('roles.manage'), route(async (req, res) => res.json({ role: await rolesService.update(req.user, req.params.id, req.body) })));
  router.delete(
    '/roles/:id',
    can('roles.manage'),
    route(async (req, res) => {
      await rolesService.remove(req.user, req.params.id);
      res.status(204).end();
    }),
  );

  router.get('/stats', can('dashboard.view'), route(async (_req, res) => res.json(await accountsService.stats())));

  router.get('/users', can('users.view'), route(async (req, res) => res.json(await accountsService.list(req.query))));
  router.post('/users', can('users.create'), route(async (req, res) => res.status(201).json(await accountsService.create(req.user, req.body))));
  router.post(
    '/users/bulk',
    can('users.create'),
    route(async (req, res) => res.status(201).json({ created: await accountsService.bulkCreate(req.user, req.body) })),
  );
  router.get('/users/:id', can('users.view'), route(async (req, res) => res.json(await accountsService.get(req.params.id))));
  // Field-level checks (users.edit for name/status, users.assign_roles for role) happen in the service.
  router.patch(
    '/users/:id',
    can('users.edit', 'users.assign_roles'),
    route(async (req, res) => res.json({ user: await accountsService.update(req.user, req.params.id, req.body ?? {}) })),
  );
  router.post(
    '/users/:id/reset-password',
    can('users.passwords'),
    route(async (req, res) => res.json(await accountsService.resetPassword(req.user, req.params.id))),
  );
  router.post(
    '/users/:id/unlock',
    can('users.passwords'),
    route(async (req, res) => {
      await accountsService.unlock(req.user, req.params.id);
      res.status(204).end();
    }),
  );
  router.delete(
    '/users/:id',
    can('users.delete'),
    route(async (req, res) => {
      await accountsService.remove(req.user, req.params.id);
      res.status(204).end();
    }),
  );

  router.get(
    '/audit',
    can('audit.view'),
    route(async (req, res) => {
      const limit = Math.min(Math.max(Number.parseInt(req.query.limit ?? '50', 10) || 50, 1), 200);
      const page = Math.max(Number.parseInt(req.query.page ?? '1', 10) || 1, 1);
      const action = typeof req.query.action === 'string' && /^[a-z._]{1,40}$/.test(req.query.action) ? req.query.action : undefined;
      res.json({ ...(await accountsService.audit({ limit, offset: (page - 1) * limit, action })), page, pageSize: limit });
    }),
  );

  router.get('/settings', can('settings.manage'), route(async (_req, res) => res.json({ settings: await accountsService.getSettings() })));
  router.patch(
    '/settings',
    can('settings.manage'),
    route(async (req, res) => res.json({ settings: await accountsService.updateSettings(req.user, req.body ?? {}) })),
  );

  // API keys for OpenAI, Khaya and YouTube. Keys go in, never come out (only the last 4 characters).
  router.get('/integrations', can('integrations.manage'), (_req, res) => res.json(integrations.list()));
  router.patch(
    '/integrations/:provider',
    can('integrations.manage'),
    route(async (req, res) => res.json({ integration: await integrations.update(req.user, req.params.provider, req.body ?? {}) })),
  );
  router.delete(
    '/integrations/:provider/key',
    can('integrations.manage'),
    route(async (req, res) => res.json({ integration: await integrations.removeKey(req.user, req.params.provider) })),
  );
  router.post(
    '/integrations/:provider/test',
    can('integrations.manage'),
    route(async (req, res) => res.json({ result: await integrations.test(req.user, req.params.provider, req.body ?? {}) })),
  );
  return router;
}
