// sessions table. Only the SHA-256 of the session token is stored, never the token itself.
import crypto from 'node:crypto';

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function createSessionsRepo(db) {
  return {
    async create({ token, userId, expiresAt, userAgent }) {
      const idHash = hashToken(token);
      await db.query('INSERT INTO sessions (id_hash, user_id, expires_at, user_agent) VALUES ($1, $2, $3, $4)', [
        idHash,
        userId,
        expiresAt,
        String(userAgent ?? '').slice(0, 200),
      ]);
      return idHash;
    },

    /** Returns the session joined with its user, or null if missing. */
    async findWithUser(token) {
      const { rows } = await db.query(
        `SELECT s.id_hash, s.user_id, s.created_at, s.last_seen_at, s.expires_at,
                u.id, u.username, u.display_name, u.role, u.status, u.must_change_password, u.settings,
                u.guardian_consent, u.consent_at, u.created_at AS user_created_at, u.updated_at, u.last_login_at, u.locked_until,
                r.name AS role_name, r.permissions AS role_permissions
         FROM sessions s JOIN users u ON u.id = s.user_id JOIN roles r ON r.id = u.role WHERE s.id_hash = $1`,
        [hashToken(token)],
      );
      return rows[0] ?? null;
    },

    async touch(idHash) {
      await db.query('UPDATE sessions SET last_seen_at = now() WHERE id_hash = $1', [idHash]);
    },

    async remove(idHash) {
      await db.query('DELETE FROM sessions WHERE id_hash = $1', [idHash]);
    },

    async removeForUser(userId, { exceptIdHash } = {}, q = db) {
      await q.query('DELETE FROM sessions WHERE user_id = $1 AND id_hash <> $2', [userId, exceptIdHash ?? '']);
    },

    async listForUser(userId) {
      const { rows } = await db.query(
        `SELECT id_hash, created_at, last_seen_at, expires_at, user_agent FROM sessions
         WHERE user_id = $1 AND expires_at > now() ORDER BY last_seen_at DESC`,
        [userId],
      );
      return rows;
    },

    /** Deletes one of the user's sessions identified by a short public id (prefix of the hash). */
    async removeByPublicId(userId, publicId) {
      const { rowCount } = await db.query('DELETE FROM sessions WHERE user_id = $1 AND left(id_hash, 16) = $2', [userId, publicId]);
      return rowCount > 0;
    },

    async purgeExpired({ idleMsByRole }) {
      const { rowCount } = await db.query(
        `DELETE FROM sessions s USING users u
         WHERE u.id = s.user_id AND (
           s.expires_at <= now()
           OR (u.role = 'admin' AND s.last_seen_at < now() - ($1::bigint * interval '1 millisecond'))
           OR (u.role <> 'admin' AND s.last_seen_at < now() - ($2::bigint * interval '1 millisecond'))
         )`,
        [idleMsByRole.admin, idleMsByRole.learner],
      );
      return rowCount;
    },
  };
}
