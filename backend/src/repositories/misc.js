// Smaller repositories: audit log, app settings, synced learning state, AI usage counters.

export function createAuditRepo(db) {
  return {
    async record({ actor, action, target, details = {} }, q = db) {
      await q.query(
        `INSERT INTO audit_log (actor_id, actor_username, action, target_id, target_username, details)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [actor?.id ?? null, actor?.username ?? 'system', action, target?.id ?? null, target?.username ?? null, JSON.stringify(details)],
      );
    },
    async list({ limit, offset, action }) {
      const params = [];
      let clause = '';
      if (action) {
        params.push(action);
        clause = `WHERE action = $1`;
      }
      const total = (await db.query(`SELECT count(*)::int AS n FROM audit_log ${clause}`, params)).rows[0].n;
      params.push(limit, offset);
      const { rows } = await db.query(
        `SELECT id, at, actor_username, action, target_username, details FROM audit_log ${clause}
         ORDER BY at DESC, id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      );
      return {
        total,
        entries: rows.map((r) => ({
          id: Number(r.id),
          at: new Date(r.at).toISOString(),
          actor: r.actor_username,
          action: r.action,
          target: r.target_username,
          details: r.details,
        })),
      };
    },
    async forUser(userId) {
      const { rows } = await db.query(
        `SELECT at, actor_username, action, target_username, details FROM audit_log
         WHERE actor_id = $1 OR target_id = $1 ORDER BY at DESC LIMIT 500`,
        [userId],
      );
      return rows.map((r) => ({ at: new Date(r.at).toISOString(), actor: r.actor_username, action: r.action, target: r.target_username, details: r.details }));
    },
    /** Erasure: keep the accountability record but remove the deleted person's username from it. */
    async anonymiseUser(userId, q = db) {
      await q.query(`UPDATE audit_log SET actor_username = '[deleted user]' WHERE actor_id = $1`, [userId]);
      await q.query(`UPDATE audit_log SET target_username = '[deleted user]' WHERE target_id = $1`, [userId]);
    },
    async purgeOlderThan(days) {
      const { rowCount } = await db.query(`DELETE FROM audit_log WHERE at < now() - ($1::int * interval '1 day')`, [days]);
      return rowCount;
    },
  };
}

export const DEFAULT_SETTINGS = Object.freeze({
  registrationOpen: false,
  aiDailyLimitPerUser: 40,
  auditRetentionDays: 365,
  minimumLearnerAgeNotice: 13,
});

export function createSettingsRepo(db) {
  return {
    async getAll() {
      const { rows } = await db.query('SELECT key, value FROM app_settings');
      const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
      return { ...DEFAULT_SETTINGS, ...stored };
    },
    async setMany(values, q = db) {
      for (const [key, value] of Object.entries(values)) {
        await q.query(
          `INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
          [key, JSON.stringify(value)],
        );
      }
    },
  };
}

export function createLearningRepo(db) {
  return {
    async get(userId, q = db) {
      const { rows } = await q.query('SELECT state, updated_at FROM learning_state WHERE user_id = $1', [userId]);
      return rows[0] ? { state: rows[0].state, updatedAt: new Date(rows[0].updated_at).toISOString() } : null;
    },
    /** Locks the user's row for a read-merge-write inside a transaction. */
    async getForUpdate(userId, q) {
      const { rows } = await q.query('SELECT state FROM learning_state WHERE user_id = $1 FOR UPDATE', [userId]);
      return rows[0]?.state ?? null;
    },
    async put(userId, state, q = db) {
      await q.query(
        `INSERT INTO learning_state (user_id, state, updated_at) VALUES ($1, $2::jsonb, now())
         ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = now()`,
        [userId, JSON.stringify(state)],
      );
    },
    async summary(userId) {
      const row = await this.get(userId);
      const s = row?.state;
      if (!s) return { topicsStudied: 0, topicsSecure: 0, quizzesCompleted: 0, trialsSaved: 0, totalXp: 0, lastSync: null };
      return {
        topicsStudied: s.progress?.length ?? 0,
        topicsSecure: (s.progress ?? []).filter((p) => p.mastery === 'Secure').length,
        quizzesCompleted: s.game?.quizzesCompleted ?? 0,
        trialsSaved: s.trials?.length ?? 0,
        totalXp: s.game?.totalXp ?? 0,
        lastSync: row.updatedAt,
      };
    },
  };
}

export function createAiUsageRepo(db) {
  const today = () => new Date().toISOString().slice(0, 10);
  return {
    /** Atomically increments today's count for the user; returns the user's and everyone's totals. */
    async increment(userId) {
      const day = today();
      const { rows } = await db.query(
        `INSERT INTO ai_usage (user_id, day, count) VALUES ($1, $2, 1)
         ON CONFLICT (user_id, day) DO UPDATE SET count = ai_usage.count + 1 RETURNING count`,
        [userId, day],
      );
      const total = (await db.query('SELECT COALESCE(sum(count), 0)::int AS n FROM ai_usage WHERE day = $1', [day])).rows[0].n;
      return { user: rows[0].count, total, day };
    },
    async decrement(userId, day) {
      await db.query('UPDATE ai_usage SET count = GREATEST(count - 1, 0) WHERE user_id = $1 AND day = $2', [userId, day]);
    },
    async todayForUser(userId) {
      const { rows } = await db.query('SELECT count FROM ai_usage WHERE user_id = $1 AND day = $2', [userId, today()]);
      return rows[0]?.count ?? 0;
    },
    async todayTotal() {
      return (await db.query('SELECT COALESCE(sum(count), 0)::int AS n FROM ai_usage WHERE day = $1', [today()])).rows[0].n;
    },
    async purgeOlderThan(days) {
      const { rowCount } = await db.query(`DELETE FROM ai_usage WHERE day < current_date - $1::int`, [days]);
      return rowCount;
    },
  };
}
