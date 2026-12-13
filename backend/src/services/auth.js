// Authentication: sign-in with lockout, server-side sessions with role-based idle/absolute
// timeouts, registration (when an admin allows it) and password changes (ADR-0007).
import crypto from 'node:crypto';
import { ApiError, badRequest, forbidden, unauthorized } from '../errors.js';
import { toPublicUser } from '../repositories/users.js';
import { hashPassword, isPwned, passwordProblem, verifyAgainstDummy, verifyPassword } from './passwords.js';

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MS = 15 * 60 * 1000;
const TOUCH_INTERVAL_MS = 60 * 1000;
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

export function normaliseUsername(value) {
  if (typeof value !== 'string') throw badRequest('Username is required.');
  const u = value.trim().toLowerCase();
  if (!USERNAME_RE.test(u)) {
    throw badRequest('Usernames are 3–32 characters: lowercase letters, numbers, dots, dashes or underscores, starting with a letter or number.');
  }
  return u;
}

export function normaliseDisplayName(value, fallback) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    throw badRequest('Display name is required.');
  }
  if (typeof value !== 'string') throw badRequest('Display name must be text.');
  // Strip control characters; collapse whitespace.
  const name = value.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();
  if (name.length < 1 || name.length > 60) throw badRequest('Display name must be 1–60 characters.');
  return name;
}

export function createAuthService({ repos, config, fetchImpl = fetch, now = () => Date.now() }) {
  const { users, sessions, audit, settings } = repos;

  async function assertAcceptablePassword(password, username) {
    const problem = passwordProblem(password, { username });
    if (problem) throw new ApiError(400, 'weak_password', problem);
    if (config.pwnedPasswordCheck && (await isPwned(password, { fetchImpl }))) {
      throw new ApiError(400, 'weak_password', 'That password has appeared in a data breach. Please choose a different one.');
    }
  }

  // Anyone with an administrative permission gets the short staff session (ADR-0007, ADR-0010).
  function policyFor(user) {
    return user.isStaff ? config.sessions.admin : config.sessions.learner;
  }

  async function startSession(user, userAgent) {
    const token = crypto.randomBytes(32).toString('base64url'); // 256 bits from a CSPRNG
    const { maxMs } = policyFor(user);
    await sessions.create({ token, userId: user.id, expiresAt: new Date(now() + maxMs), userAgent });
    return { token, maxAgeMs: maxMs };
  }

  return {
    assertAcceptablePassword,

    async login({ username, password, userAgent }) {
      const genericFailure = () => new ApiError(401, 'invalid_credentials', 'Incorrect username or password.');
      let name;
      try {
        name = normaliseUsername(username);
      } catch {
        await verifyAgainstDummy(String(password ?? ''));
        throw genericFailure();
      }
      if (typeof password !== 'string' || password.length === 0 || password.length > 1024) throw genericFailure();
      const row = await users.findForLogin(name);
      if (!row) {
        await verifyAgainstDummy(password);
        throw genericFailure();
      }
      if (row.locked_until && new Date(row.locked_until).getTime() > now()) {
        await verifyAgainstDummy(password);
        throw new ApiError(423, 'account_locked', 'Too many failed attempts. Try again in 15 minutes or ask your administrator.');
      }
      const ok = await verifyPassword(password, row.password_hash);
      if (!ok) {
        await users.recordFailedLogin(row.id, { maxFailures: MAX_FAILED_LOGINS, lockMs: LOCK_MS });
        if (row.failed_logins + 1 >= MAX_FAILED_LOGINS) {
          await audit.record({ actor: { id: row.id, username: row.username }, action: 'auth.locked', target: { id: row.id, username: row.username } });
        }
        throw genericFailure();
      }
      if (row.status !== 'active') throw new ApiError(403, 'account_disabled', 'This account is disabled. Please contact your administrator.');
      await users.recordSuccessfulLogin(row.id);
      const user = await users.findById(row.id);
      const session = await startSession(user, userAgent);
      await audit.record({ actor: user, action: 'auth.login', target: user });
      return { user, ...session };
    },

    /** Resolves a session token to { user, idHash } or null; enforces idle and absolute expiry. */
    async resolve(token) {
      if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
      const row = await sessions.findWithUser(token);
      if (!row) return null;
      const t = now();
      const user = toPublicUser({ ...row, created_at: row.user_created_at });
      const { idleMs } = policyFor(user);
      const expired = new Date(row.expires_at).getTime() <= t || new Date(row.last_seen_at).getTime() + idleMs <= t;
      if (expired || row.status !== 'active') {
        await sessions.remove(row.id_hash);
        return null;
      }
      if (t - new Date(row.last_seen_at).getTime() > TOUCH_INTERVAL_MS) await sessions.touch(row.id_hash);
      return { user, idHash: row.id_hash };
    },

    async logout(idHash) {
      if (idHash) await sessions.remove(idHash);
    },

    async register({ username, password, displayName, consent, guardianConsent, userAgent }) {
      const current = await settings.getAll();
      if (!current.registrationOpen) throw forbidden('Sign-up is closed. Ask your administrator for an account.');
      if (consent !== true) throw badRequest('Please read and accept the privacy notice to create an account.');
      const name = normaliseUsername(username);
      const display = normaliseDisplayName(displayName, name);
      await assertAcceptablePassword(password, name);
      if (await users.findByUsername(name)) throw new ApiError(409, 'username_taken', 'That username is already taken.');
      const passwordHash = await hashPassword(password);
      let user;
      try {
        user = await users.create(null, {
          username: name,
          displayName: display,
          role: 'learner',
          passwordHash,
          mustChangePassword: false,
          consent: true,
          guardianConsent: guardianConsent === true,
        });
      } catch (err) {
        if (err?.code === '23505') throw new ApiError(409, 'username_taken', 'That username is already taken.');
        throw err;
      }
      await audit.record({ actor: user, action: 'auth.register', target: user });
      const session = await startSession(user, userAgent);
      return { user, ...session };
    },

    async changePassword({ user, idHash, currentPassword, newPassword }) {
      const stored = await users.passwordHash(user.id);
      if (!stored || !(await verifyPassword(String(currentPassword ?? ''), stored))) {
        throw new ApiError(400, 'invalid_credentials', 'Your current password is incorrect.');
      }
      if (currentPassword === newPassword) throw new ApiError(400, 'weak_password', 'Choose a new password that is different from the current one.');
      await assertAcceptablePassword(newPassword, user.username);
      await users.setPassword(user.id, await hashPassword(newPassword), { mustChange: false });
      // Sign out every other device.
      await sessions.removeForUser(user.id, { exceptIdHash: idHash });
      await audit.record({ actor: user, action: 'auth.password_changed', target: user });
    },

    requireUser(user) {
      if (!user) throw unauthorized();
      return user;
    },
  };
}
