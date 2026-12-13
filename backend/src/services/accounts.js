// Account administration (permission-checked, ADR-0010) and the self-service privacy rights
// (export, correction, erasure) — ADR-0007, Ghana Data Protection Act 2012 (Act 843).
import { ApiError, badRequest, conflict, forbidden, notFound } from '../errors.js';
import { normaliseDisplayName, normaliseUsername } from './auth.js';
import { generatePassphrase, hashPassword, verifyPassword } from './passwords.js';
import { LEARNER_ROLE, SUPER_ADMIN_ROLE, hasPermission } from './permissions.js';
import { canAssign, canManage } from './roles.js';
import { EMPTY_STATE, mergeStates, validateState } from './sync.js';

const STATUSES = ['active', 'disabled'];
const ROLE_ID_RE = /^[a-z][a-z0-9_]{1,39}$/;
const PUBLIC_SETTINGS = ['registrationOpen', 'aiDailyLimitPerUser', 'auditRetentionDays'];
export const MAX_BULK = 200;

export function createAccountsService({ db, repos, authService }) {
  const { users, sessions, audit, settings, learning, aiUsage, roles } = repos;

  /** Checks the actor may give `roleId` to someone; returns the role. */
  // `q` must be passed inside a transaction: PGlite has one connection, so a query outside it would wait forever.
  async function assignableRole(actor, roleId, q) {
    if (typeof roleId !== 'string' || !ROLE_ID_RE.test(roleId)) throw badRequest('Choose a valid role.');
    const role = await roles.find(roleId, q);
    if (!role) throw badRequest('That role does not exist.');
    if (roleId !== LEARNER_ROLE && !hasPermission(actor, 'users.assign_roles')) {
      throw forbidden('You need the "Change a user\'s role" permission to create staff accounts.');
    }
    if (!canAssign(actor, role)) throw forbidden(`You can't give the ${role.name} role: it has permissions you don't have.`);
    return role;
  }

  function assertCanManage(actor, target) {
    if (!canManage(actor, target)) throw forbidden(`You can't manage ${target.displayName}: their role has permissions you don't have.`);
  }

  async function mustFind(id) {
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) throw notFound('User not found.');
    const user = await users.findById(id);
    if (!user) throw notFound('User not found.');
    return user;
  }

  async function createOne(actor, input, q) {
    const username = normaliseUsername(input.username);
    const displayName = normaliseDisplayName(input.displayName, username);
    const role = (await assignableRole(actor, input.role ?? LEARNER_ROLE, q)).id;
    let temporaryPassword;
    let password = input.password;
    if (password === undefined || password === null || password === '') {
      temporaryPassword = generatePassphrase();
      password = temporaryPassword;
    } else {
      await authService.assertAcceptablePassword(password, username);
    }
    const passwordHash = await hashPassword(password);
    try {
      const user = await users.create(q, {
        username,
        displayName,
        role,
        passwordHash,
        // Admin-chosen and generated passwords must be changed by the user at first sign-in.
        mustChangePassword: true,
        createdBy: actor.id,
      });
      await audit.record({ actor, action: 'admin.user_created', target: user, details: { role } }, q);
      return { user, temporaryPassword };
    } catch (err) {
      if (err?.code === '23505') throw conflict('username_taken', `The username "${username}" is already taken.`);
      throw err;
    }
  }

  async function assertNotLastAdmin(target, change) {
    if (target.role !== SUPER_ADMIN_ROLE || target.status !== 'active') return;
    const losesAdmin = change === 'delete' || change === 'demote' || change === 'disable';
    if (losesAdmin && (await users.countActiveAdmins()) <= 1) {
      throw conflict('last_admin', 'This is the only active super administrator. Create or enable another one first.');
    }
  }

  async function deleteUserAndData(target, actor, action) {
    await db.transaction(async (tx) => {
      await audit.record({ actor, action, target }, tx);
      await audit.anonymiseUser(target.id, tx);
      await users.remove(target.id, tx); // sessions, learning_state, ai_usage cascade
    });
  }

  return {
    // ---------- admin ----------
    async list(query) {
      const limit = Math.min(Math.max(Number.parseInt(query.limit ?? '25', 10) || 25, 1), 100);
      const page = Math.max(Number.parseInt(query.page ?? '1', 10) || 1, 1);
      const search = typeof query.search === 'string' ? query.search.trim().slice(0, 64) : '';
      const role = query.role === 'staff' || (typeof query.role === 'string' && ROLE_ID_RE.test(query.role)) ? query.role : undefined;
      const status = STATUSES.includes(query.status) ? query.status : undefined;
      const { total, users: rows } = await users.list({ search, role, status, limit, offset: (page - 1) * limit });
      return { users: rows, total, page, pageSize: limit };
    },

    async create(actor, input) {
      return db.transaction((tx) => createOne(actor, input ?? {}, tx));
    },

    async bulkCreate(actor, input) {
      const list = input?.users;
      if (!Array.isArray(list) || list.length === 0 || list.length > MAX_BULK) {
        throw badRequest(`Provide between 1 and ${MAX_BULK} users.`);
      }
      // Validate everything first so the batch is all-or-nothing.
      const seen = new Set();
      for (const [i, u] of list.entries()) {
        let name;
        try {
          name = normaliseUsername(u?.username);
          normaliseDisplayName(u?.displayName, name);
        } catch (err) {
          throw badRequest(`Row ${i + 1}: ${err.message}`);
        }
        if (seen.has(name)) throw badRequest(`Row ${i + 1}: duplicate username "${name}".`);
        seen.add(name);
        if (u.role !== undefined && u.role !== 'learner') throw badRequest(`Row ${i + 1}: bulk import creates learners only.`);
      }
      return db.transaction(async (tx) => {
        const created = [];
        for (const u of list) created.push(await createOne(actor, { username: u.username, displayName: u.displayName, role: 'learner' }, tx));
        return created;
      });
    },

    async get(id) {
      const user = await mustFind(id);
      const [progress, sessionsList, aiToday] = await Promise.all([learning.summary(id), sessions.listForUser(id), aiUsage.todayForUser(id)]);
      return { user, progress, activeSessions: sessionsList.length, aiRequestsToday: aiToday };
    },

    async update(actor, id, input) {
      const target = await mustFind(id);
      assertCanManage(actor, target);
      const changes = {};
      const needEdit = () => {
        if (!hasPermission(actor, 'users.edit')) throw forbidden('You need the "Rename, enable and disable users" permission.');
      };
      if (input.displayName !== undefined) {
        needEdit();
        changes.displayName = normaliseDisplayName(input.displayName);
      }
      if (input.role !== undefined && input.role !== target.role) {
        if (!hasPermission(actor, 'users.assign_roles')) throw forbidden('You need the "Change a user\'s role" permission.');
        if (target.id === actor.id) throw forbidden("You can't change your own role. Ask another administrator.");
        await assignableRole(actor, input.role);
        if (target.role === SUPER_ADMIN_ROLE) await assertNotLastAdmin(target, 'demote');
        changes.role = input.role;
      }
      if (input.status !== undefined) {
        needEdit();
        if (!STATUSES.includes(input.status)) throw badRequest('Status must be active or disabled.');
        if (target.id === actor.id && input.status === 'disabled') throw forbidden("You can't disable your own account.");
        if (input.status === 'disabled') await assertNotLastAdmin(target, 'disable');
        changes.status = input.status;
      }
      if (Object.keys(changes).length === 0) throw badRequest('Nothing to change.');
      const updated = await users.update(id, changes);
      // Disabling or changing role ends existing sessions so new permissions apply immediately.
      if (changes.status === 'disabled' || (changes.role && changes.role !== target.role)) await sessions.removeForUser(id);
      await audit.record({ actor, action: 'admin.user_updated', target: updated, details: changes });
      return updated;
    },

    async resetPassword(actor, id) {
      const target = await mustFind(id);
      assertCanManage(actor, target);
      const temporaryPassword = generatePassphrase();
      await users.setPassword(id, await hashPassword(temporaryPassword), { mustChange: true });
      await sessions.removeForUser(id);
      await audit.record({ actor, action: 'admin.password_reset', target });
      return { temporaryPassword };
    },

    async unlock(actor, id) {
      const target = await mustFind(id);
      assertCanManage(actor, target);
      await users.unlock(id);
      await audit.record({ actor, action: 'admin.user_unlocked', target });
    },

    async remove(actor, id) {
      const target = await mustFind(id);
      if (target.id === actor.id) throw forbidden('Use "Delete my account" in your own account settings.');
      assertCanManage(actor, target);
      await assertNotLastAdmin(target, 'delete');
      await deleteUserAndData(target, actor, 'admin.user_deleted');
    },

    async stats() {
      const [counts, aiToday, current] = await Promise.all([users.stats(), aiUsage.todayTotal(), settings.getAll()]);
      return { users: counts, aiRequestsToday: aiToday, aiDailyLimitPerUser: current.aiDailyLimitPerUser };
    },

    audit(query) {
      return audit.list(query);
    },

    async getSettings() {
      const all = await settings.getAll();
      return Object.fromEntries(PUBLIC_SETTINGS.map((k) => [k, all[k]]));
    },

    async updateSettings(actor, input) {
      const values = {};
      if (input.registrationOpen !== undefined) {
        if (typeof input.registrationOpen !== 'boolean') throw badRequest('registrationOpen must be true or false.');
        values.registrationOpen = input.registrationOpen;
      }
      if (input.aiDailyLimitPerUser !== undefined) {
        const n = input.aiDailyLimitPerUser;
        if (!Number.isInteger(n) || n < 0 || n > 1000) throw badRequest('AI daily limit must be a whole number from 0 to 1000.');
        values.aiDailyLimitPerUser = n;
      }
      if (input.auditRetentionDays !== undefined) {
        const n = input.auditRetentionDays;
        if (!Number.isInteger(n) || n < 30 || n > 3650) throw badRequest('Audit retention must be 30–3650 days.');
        values.auditRetentionDays = n;
      }
      if (Object.keys(values).length === 0) throw badRequest('Nothing to change.');
      await settings.setMany(values);
      await audit.record({ actor, action: 'admin.settings_updated', details: values });
      return this.getSettings();
    },

    // ---------- self-service ----------
    async updateProfile(user, input) {
      const changes = {};
      if (input.displayName !== undefined) changes.displayName = normaliseDisplayName(input.displayName);
      if (input.settings !== undefined) {
        const s = input.settings;
        if (!s || typeof s !== 'object' || Array.isArray(s)) throw badRequest('Settings must be an object.');
        const next = { ...user.settings };
        if (s.textSize !== undefined) {
          if (!['normal', 'large', 'xlarge'].includes(s.textSize)) throw badRequest('Invalid text size.');
          next.textSize = s.textSize;
        }
        if (s.highContrast !== undefined) {
          if (typeof s.highContrast !== 'boolean') throw badRequest('highContrast must be true or false.');
          next.highContrast = s.highContrast;
        }
        changes.settings = next;
      }
      if (Object.keys(changes).length === 0) throw badRequest('Nothing to change.');
      return users.update(user.id, changes);
    },

    async listSessions(user, currentIdHash) {
      const rows = await sessions.listForUser(user.id);
      return rows.map((s) => ({
        id: s.id_hash.slice(0, 16),
        current: s.id_hash === currentIdHash,
        createdAt: new Date(s.created_at).toISOString(),
        lastSeenAt: new Date(s.last_seen_at).toISOString(),
        expiresAt: new Date(s.expires_at).toISOString(),
        device: s.user_agent,
      }));
    },

    async revokeSession(user, publicId) {
      if (typeof publicId !== 'string' || !/^[0-9a-f]{16}$/.test(publicId)) throw notFound('Session not found.');
      if (!(await sessions.removeByPublicId(user.id, publicId))) throw notFound('Session not found.');
    },

    async exportData(user) {
      const [profile, state, sessionList, activity, aiToday] = await Promise.all([
        users.findById(user.id),
        learning.get(user.id),
        sessions.listForUser(user.id),
        audit.forUser(user.id),
        aiUsage.todayForUser(user.id),
      ]);
      return {
        exportedAt: new Date().toISOString(),
        notice:
          'This file contains all personal data BioMate holds about you on this server. AI questions and photos are not stored by BioMate.',
        profile,
        learningState: state?.state ?? EMPTY_STATE,
        sessions: sessionList.map((s) => ({ createdAt: s.created_at, lastSeenAt: s.last_seen_at, device: s.user_agent })),
        accountActivity: activity,
        aiRequestsToday: aiToday,
      };
    },

    async deleteOwnAccount(user, password) {
      const stored = await users.passwordHash(user.id);
      if (!stored || !(await verifyPassword(String(password ?? ''), stored))) {
        throw new ApiError(400, 'invalid_credentials', 'Your password is incorrect.');
      }
      await assertNotLastAdmin(user, 'delete');
      await deleteUserAndData(user, user, 'self.account_deleted');
    },

    async sync(user, incoming) {
      const clientState = validateState(incoming);
      return db.transaction(async (tx) => {
        const stored = await learning.getForUpdate(user.id, tx);
        const merged = mergeStates(stored ? validateState(stored) : EMPTY_STATE, clientState);
        await learning.put(user.id, merged, tx);
        return merged;
      });
    },
  };
}
