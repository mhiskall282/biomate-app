// Data-retention jobs (Act 843 s.24: keep data no longer than necessary).
export const AI_USAGE_RETENTION_DAYS = 90;

export function createMaintenance({ repos, config, log = console }) {
  async function runOnce() {
    const { auditRetentionDays } = await repos.settings.getAll();
    const sessions = await repos.sessions.purgeExpired({
      idleMsByRole: { admin: config.sessions.admin.idleMs, learner: config.sessions.learner.idleMs },
    });
    const audit = await repos.audit.purgeOlderThan(auditRetentionDays);
    const aiUsage = await repos.aiUsage.purgeOlderThan(AI_USAGE_RETENTION_DAYS);
    log.info(JSON.stringify({ level: 'info', msg: 'retention purge', sessions, audit, aiUsage }));
    return { sessions, audit, aiUsage };
  }

  let timer;
  return {
    runOnce,
    start(intervalMs = 6 * 3_600_000) {
      const tick = () => runOnce().catch((err) => log.error(JSON.stringify({ level: 'error', msg: 'retention purge failed', error: err?.message })));
      tick();
      timer = setInterval(tick, intervalMs);
      timer.unref?.();
    },
    stop() {
      clearInterval(timer);
    },
  };
}
