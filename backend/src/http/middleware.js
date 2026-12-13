// Cross-cutting HTTP concerns: session cookie, CSRF defence, authorisation, AI quotas.
import { ApiError, forbidden, unauthorized } from '../errors.js';
import { hasPermission } from '../services/permissions.js';

export const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function cookieName(config) {
  // The __Host- prefix forces Secure, Path=/ and no Domain (OWASP); only valid over HTTPS.
  return config.cookieSecure ? '__Host-biomate_session' : 'biomate_session';
}

export function setSessionCookie(res, config, token, maxAgeMs) {
  res.cookie(cookieName(config), token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  });
}

export function clearSessionCookie(res, config) {
  res.clearCookie(cookieName(config), { httpOnly: true, secure: config.cookieSecure, sameSite: 'lax', path: '/' });
}

/** Attaches req.user and req.sessionIdHash when a valid session cookie is present. */
export function loadSession({ config, authService }) {
  return asyncRoute(async (req, _res, next) => {
    const token = req.cookies?.[cookieName(config)];
    if (token) {
      const resolved = await authService.resolve(token);
      if (resolved) {
        req.user = resolved.user;
        req.sessionIdHash = resolved.idHash;
      }
    }
    next();
  });
}

/**
 * CSRF defence for cookie-authenticated, state-changing requests (OWASP CSRF cheat sheet):
 * SameSite=Lax cookies + Fetch Metadata + Origin verification + JSON-only bodies
 * (a cross-site HTML form cannot send application/json without a CORS preflight, which we never allow).
 */
export function csrfGuard({ config }) {
  return (req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const site = req.get('sec-fetch-site');
    if (site && !['same-origin', 'none'].includes(site)) return next(forbidden('Cross-site request blocked.'));
    const origin = req.get('origin');
    if (origin) {
      let host;
      try {
        host = new URL(origin).host;
      } catch {
        return next(forbidden('Cross-site request blocked.'));
      }
      const allowed = config.publicOrigin ? new URL(config.publicOrigin).host : req.get('host');
      if (host !== allowed) return next(forbidden('Cross-site request blocked.'));
    }
    const hasBody = Number(req.get('content-length') ?? 0) > 0 || req.get('transfer-encoding');
    if (hasBody && !req.is('application/json')) {
      return next(new ApiError(415, 'unsupported_media_type', 'Requests must be sent as JSON.'));
    }
    next();
  };
}

export function requireUser(req, _res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

/** Until a temporary password is replaced, only the password-change and session routes work. */
export function requirePasswordCurrent(req, _res, next) {
  if (req.user?.mustChangePassword) {
    return next(new ApiError(403, 'password_change_required', 'Please choose a new password to continue.'));
  }
  next();
}

/** Staff = anyone whose role grants at least one administrative permission (ADR-0010). */
export function requireStaff(req, _res, next) {
  if (!req.user) return next(unauthorized());
  if (!req.user.isStaff) return next(forbidden());
  next();
}

/** Allows the request when the user holds any one of the given permissions. */
export function requirePermission(...permissions) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!permissions.some((p) => hasPermission(req.user, p))) return next(forbidden());
    next();
  };
}

/**
 * Per-user daily AI quota (admin setting) + persistent global daily cap. Counts are refunded for
 * requests that never reached a provider (4xx except 429, or 503 not configured / out of credit).
 */
export function aiQuota({ repos, config }) {
  return asyncRoute(async (req, res, next) => {
    const { aiDailyLimitPerUser } = await repos.settings.getAll();
    const { user, total, day } = await repos.aiUsage.increment(req.user.id);
    if (user > aiDailyLimitPerUser || total > config.dailyAiRequestLimit) {
      await repos.aiUsage.decrement(req.user.id, day);
      const message =
        user > aiDailyLimitPerUser
          ? `You've used today's ${aiDailyLimitPerUser} AI requests. Your limit resets tomorrow.`
          : "BioMate has reached today's AI usage limit. Please try again tomorrow.";
      return next(new ApiError(429, 'daily_limit', message));
    }
    res.on('finish', () => {
      const s = res.statusCode;
      if ((s >= 400 && s < 500 && s !== 429) || s === 503) repos.aiUsage.decrement(req.user.id, day).catch(() => {});
    });
    next();
  });
}
