// roles and integrations tables (ADR-0010, ADR-0011). SQL only; rules live in the services.
import { permissionsForRole } from '../services/permissions.js';

function toRole(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    permissions: permissionsForRole(row.id, row.permissions),
    system: row.system,
    userCount: row.user_count === undefined ? undefined : Number(row.user_count),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export function createRolesRepo(db) {
  return {
    async list() {
      const { rows } = await db.query(
        `SELECT r.*, (SELECT count(*) FROM users u WHERE u.role = r.id) AS user_count FROM roles r
         ORDER BY r.system DESC, (r.id = 'learner'), lower(r.name)`,
      );
      return rows.map(toRole);
    },
    async find(id, q = db) {
      const { rows } = await q.query(
        `SELECT r.*, (SELECT count(*) FROM users u WHERE u.role = r.id) AS user_count FROM roles r WHERE r.id = $1`,
        [id],
      );
      return rows[0] ? toRole(rows[0]) : null;
    },
    async insert({ id, name, description, permissions }, q = db) {
      await q.query('INSERT INTO roles (id, name, description, permissions) VALUES ($1, $2, $3, $4::jsonb)', [
        id,
        name,
        description,
        JSON.stringify(permissions),
      ]);
      return this.find(id, q);
    },
    /** Seeds a role only if no role with that id exists (used for the default staff roles). */
    async insertIfMissing({ id, name, description, permissions }) {
      await db.query(
        `INSERT INTO roles (id, name, description, permissions) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT DO NOTHING`,
        [id, name, description, JSON.stringify(permissions)],
      );
    },
    async update(id, { name, description, permissions }, q = db) {
      await q.query(
        `UPDATE roles SET name = COALESCE($2, name), description = COALESCE($3, description),
           permissions = COALESCE($4::jsonb, permissions), updated_at = now() WHERE id = $1`,
        [id, name ?? null, description ?? null, permissions ? JSON.stringify(permissions) : null],
      );
      return this.find(id, q);
    },
    async remove(id, q = db) {
      const { rowCount } = await q.query('DELETE FROM roles WHERE id = $1 AND NOT system', [id]);
      return rowCount > 0;
    },
  };
}

export function createIntegrationsRepo(db) {
  return {
    async all() {
      const { rows } = await db.query('SELECT * FROM integrations');
      return Object.fromEntries(rows.map((r) => [r.provider, r]));
    },
    async upsert(provider, { secretCiphertext, secretLast4, enabled, options, updatedBy }) {
      // undefined = keep the current value; null secret = remove the stored key.
      await db.query(
        `INSERT INTO integrations (provider, secret_ciphertext, secret_last4, enabled, options, updated_by)
         VALUES ($1, $2, $3, COALESCE($4, true), COALESCE($5::jsonb, '{}'::jsonb), $6)
         ON CONFLICT (provider) DO UPDATE SET
           secret_ciphertext = CASE WHEN $7 THEN EXCLUDED.secret_ciphertext ELSE integrations.secret_ciphertext END,
           secret_last4 = CASE WHEN $7 THEN EXCLUDED.secret_last4 ELSE integrations.secret_last4 END,
           enabled = COALESCE($4, integrations.enabled),
           options = COALESCE($5::jsonb, integrations.options),
           updated_by = $6,
           updated_at = now()`,
        [
          provider,
          secretCiphertext ?? null,
          secretLast4 ?? null,
          enabled ?? null,
          options ? JSON.stringify(options) : null,
          updatedBy,
          secretCiphertext !== undefined,
        ],
      );
    },
  };
}
