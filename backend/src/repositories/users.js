// users table. Never returns password_hash outside this module except via findForLogin.
// Every read joins the user's role so permissions are always current (a role edit applies at once).
import { permissionsForRole } from '../services/permissions.js';

const SELECT_USER = `SELECT u.id, u.username, u.display_name, u.role, u.status, u.must_change_password, u.settings,
  u.guardian_consent, u.consent_at, u.created_at, u.updated_at, u.last_login_at, u.locked_until,
  r.name AS role_name, r.permissions AS role_permissions
  FROM users u JOIN roles r ON r.id = u.role`;

export function toPublicUser(row) {
  if (!row) return null;
  const permissions = permissionsForRole(row.role, row.role_permissions);
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    roleName: row.role_name ?? row.role,
    permissions,
    isStaff: permissions.length > 0,
    status: row.status,
    mustChangePassword: row.must_change_password,
    settings: row.settings ?? {},
    guardianConsent: row.guardian_consent,
    consentAt: row.consent_at ? new Date(row.consent_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).toISOString() : null,
    lockedUntil: row.locked_until ? new Date(row.locked_until).toISOString() : null,
  };
}

export function createUsersRepo(db) {
  return {
    async create(q, { username, displayName, role, passwordHash, mustChangePassword, createdBy, consent, guardianConsent }) {
      const { rows } = await (q ?? db).query(
        `INSERT INTO users (username, display_name, role, password_hash, must_change_password, created_by, consent_at, guardian_consent)
         VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7::boolean THEN now() ELSE NULL END, $8)
         RETURNING id`,
        [username, displayName, role, passwordHash, mustChangePassword, createdBy ?? null, Boolean(consent), Boolean(guardianConsent)],
      );
      return this.findById(rows[0].id, q ?? db);
    },

    async findById(id, q = db) {
      const { rows } = await q.query(`${SELECT_USER} WHERE u.id = $1`, [id]);
      return toPublicUser(rows[0]);
    },

    async findByUsername(username, q = db) {
      const { rows } = await q.query(`${SELECT_USER} WHERE u.username = $1`, [username]);
      return toPublicUser(rows[0]);
    },

    /** Includes the hash and lockout fields; used only by the auth service. */
    async findForLogin(username) {
      const { rows } = await db.query(
        `SELECT id, username, role, status, password_hash, failed_logins, locked_until FROM users WHERE username = $1`,
        [username],
      );
      return rows[0] ?? null;
    },

    async passwordHash(id) {
      const { rows } = await db.query('SELECT password_hash FROM users WHERE id = $1', [id]);
      return rows[0]?.password_hash ?? null;
    },

    async recordFailedLogin(id, { maxFailures, lockMs }) {
      await db.query(
        `UPDATE users SET failed_logins = failed_logins + 1,
           locked_until = CASE WHEN failed_logins + 1 >= $2 THEN now() + ($3::int * interval '1 millisecond') ELSE locked_until END
         WHERE id = $1`,
        [id, maxFailures, lockMs],
      );
    },

    async recordSuccessfulLogin(id) {
      await db.query('UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = now() WHERE id = $1', [id]);
    },

    async setPassword(id, passwordHash, { mustChange }, q = db) {
      await q.query(
        `UPDATE users SET password_hash = $2, must_change_password = $3, failed_logins = 0, locked_until = NULL, updated_at = now()
         WHERE id = $1`,
        [id, passwordHash, mustChange],
      );
    },

    async update(id, { displayName, role, status, settings }, q = db) {
      const { rows } = await q.query(
        `UPDATE users SET
           display_name = COALESCE($2, display_name),
           role = COALESCE($3, role),
           status = COALESCE($4, status),
           settings = COALESCE($5::jsonb, settings),
           updated_at = now()
         WHERE id = $1 RETURNING id`,
        [id, displayName ?? null, role ?? null, status ?? null, settings ? JSON.stringify(settings) : null],
      );
      return rows[0] ? this.findById(id, q) : null;
    },

    async unlock(id) {
      await db.query('UPDATE users SET failed_logins = 0, locked_until = NULL, updated_at = now() WHERE id = $1', [id]);
    },

    async remove(id, q = db) {
      const { rowCount } = await q.query('DELETE FROM users WHERE id = $1', [id]);
      return rowCount > 0;
    },

    async countActiveAdmins(q = db) {
      const { rows } = await q.query(`SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND status = 'active'`);
      return rows[0].n;
    },

    async list({ search, role, status, limit, offset }) {
      const where = [];
      const params = [];
      if (search) {
        params.push(`%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
        where.push(`(u.username ILIKE $${params.length} OR u.display_name ILIKE $${params.length})`);
      }
      if (role === 'staff') {
        where.push(`u.role <> 'learner'`);
      } else if (role) {
        params.push(role);
        where.push(`u.role = $${params.length}`);
      }
      if (status) {
        params.push(status);
        where.push(`u.status = $${params.length}`);
      }
      const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const total = (await db.query(`SELECT count(*)::int AS n FROM users u ${clause}`, params)).rows[0].n;
      params.push(limit, offset);
      const { rows } = await db.query(
        `${SELECT_USER} ${clause} ORDER BY u.created_at DESC, u.username LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      );
      return { total, users: rows.map(toPublicUser) };
    },

    async stats() {
      const { rows } = await db.query(`SELECT
        count(*)::int AS total,
        count(*) FILTER (WHERE role = 'admin')::int AS admins,
        count(*) FILTER (WHERE role <> 'learner')::int AS staff,
        count(*) FILTER (WHERE role = 'learner')::int AS learners,
        count(*) FILTER (WHERE status = 'disabled')::int AS disabled,
        count(*) FILTER (WHERE last_login_at > now() - interval '7 days')::int AS active7d
        FROM users`);
      return rows[0];
    },

    async countByRole(roleId, q = db) {
      const { rows } = await q.query('SELECT count(*)::int AS n FROM users WHERE role = $1', [roleId]);
      return rows[0].n;
    },
  };
}
