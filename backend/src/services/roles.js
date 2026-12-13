// Role management with privilege-escalation protection (ADR-0010):
// - you can only grant permissions you hold yourself;
// - you can't edit a role that holds permissions you lack, or the role you are in;
// - the system roles (Super administrator, Learner) can't be edited or deleted;
// - a role still assigned to someone can't be deleted.
import crypto from 'node:crypto';
import { ApiError, badRequest, conflict, forbidden, notFound } from '../errors.js';
import { DEFAULT_ROLES, PERMISSION_GROUPS, SUPER_ADMIN_ROLE, isSubset, normalisePermissions } from './permissions.js';

const ROLE_ID_RE = /^[a-z][a-z0-9_]{1,39}$/;

function cleanText(value, { field, min, max }) {
  if (typeof value !== 'string') throw badRequest(`${field} must be text.`);
  const text = value.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();
  if (text.length < min || text.length > max) throw badRequest(`${field} must be ${min}–${max} characters.`);
  return text;
}

function slugFor(name) {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 30);
  const id = /^[a-z]/.test(base) ? base : `role_${base}`;
  return ROLE_ID_RE.test(id) ? id : `role_${crypto.randomBytes(4).toString('hex')}`;
}

export function createRolesService({ db, repos }) {
  const { roles, users, audit, settings } = repos;

  async function mustFind(id) {
    if (typeof id !== 'string' || !ROLE_ID_RE.test(id)) throw notFound('Role not found.');
    const role = await roles.find(id);
    if (!role) throw notFound('Role not found.');
    return role;
  }

  function parsePermissions(input, actor) {
    if (!Array.isArray(input)) throw badRequest('Permissions must be a list.');
    const perms = normalisePermissions(input);
    if (!isSubset(perms, actor.permissions)) {
      throw forbidden("You can only give a role permissions that you have yourself.");
    }
    return perms;
  }

  return {
    catalogue() {
      return PERMISSION_GROUPS;
    },

    list() {
      return roles.list();
    },

    get: mustFind,

    /** Roles the actor may give to a user: learners always; others only if their permissions are a subset of the actor's. */
    async assignable(actor) {
      const all = await roles.list();
      return all.filter((r) => canAssign(actor, r));
    },

    async create(actor, input) {
      const name = cleanText(input?.name, { field: 'Role name', min: 2, max: 60 });
      const description = input?.description === undefined ? '' : cleanText(input.description, { field: 'Description', min: 0, max: 200 });
      const permissions = parsePermissions(input?.permissions ?? [], actor);
      let id = slugFor(name);
      if (await roles.find(id)) id = `${id.slice(0, 30)}_${crypto.randomBytes(3).toString('hex')}`;
      try {
        const role = await roles.insert({ id, name, description, permissions });
        await audit.record({ actor, action: 'admin.role_created', details: { role: id, name, permissions } });
        return role;
      } catch (err) {
        if (err?.code === '23505') throw conflict('role_exists', `A role called "${name}" already exists.`);
        throw err;
      }
    },

    async update(actor, id, input) {
      const role = await mustFind(id);
      if (role.system) throw forbidden(`The ${role.name} role is built in and can't be changed.`);
      if (actor.role === role.id) throw forbidden("You can't change the role you are in. Ask another administrator.");
      if (!isSubset(role.permissions, actor.permissions)) throw forbidden('This role has permissions you do not have, so you cannot edit it.');
      const changes = {};
      if (input?.name !== undefined) changes.name = cleanText(input.name, { field: 'Role name', min: 2, max: 60 });
      if (input?.description !== undefined) changes.description = cleanText(input.description, { field: 'Description', min: 0, max: 200 });
      if (input?.permissions !== undefined) changes.permissions = parsePermissions(input.permissions, actor);
      if (Object.keys(changes).length === 0) throw badRequest('Nothing to change.');
      try {
        const updated = await roles.update(id, changes);
        await audit.record({
          actor,
          action: 'admin.role_updated',
          details: { role: id, ...changes, ...(changes.permissions ? { previousPermissions: role.permissions } : {}) },
        });
        return updated;
      } catch (err) {
        if (err?.code === '23505') throw conflict('role_exists', `A role called "${changes.name}" already exists.`);
        throw err;
      }
    },

    async remove(actor, id) {
      const role = await mustFind(id);
      if (role.system) throw forbidden(`The ${role.name} role is built in and can't be deleted.`);
      if (!isSubset(role.permissions, actor.permissions)) throw forbidden('This role has permissions you do not have, so you cannot delete it.');
      await db.transaction(async (tx) => {
        if ((await users.countByRole(id, tx)) > 0) {
          throw new ApiError(409, 'role_in_use', 'People still have this role. Give them another role first.');
        }
        await roles.remove(id, tx);
        await audit.record({ actor, action: 'admin.role_deleted', details: { role: id, name: role.name } }, tx);
      });
    },

    /** Inserts the starter roles once per installation; deleting one later does not bring it back. */
    async seedDefaults() {
      const current = await settings.getAll();
      if (current.defaultRolesSeeded) return;
      for (const r of DEFAULT_ROLES) await roles.insertIfMissing({ ...r, permissions: normalisePermissions(r.permissions) });
      await settings.setMany({ defaultRolesSeeded: true });
    },
  };
}

/** Super administrators assign any role; others only roles within their own permissions, and never 'admin'. */
export function canAssign(actor, role) {
  if (actor.role === SUPER_ADMIN_ROLE) return true;
  if (role.id === SUPER_ADMIN_ROLE) return false;
  return isSubset(role.permissions, actor.permissions);
}

/** You may only manage people whose permissions are within yours; only super administrators manage super administrators. */
export function canManage(actor, target) {
  if (actor.role === SUPER_ADMIN_ROLE) return true;
  if (target.role === SUPER_ADMIN_ROLE) return false;
  return isSubset(target.permissions, actor.permissions);
}
