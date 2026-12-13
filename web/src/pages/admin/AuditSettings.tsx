// Audit log and server settings.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AdminSettings, type AuditEntry } from '../../api/client';
import { EmptyState, ErrorBox, Spinner } from '../../components/ui';
import { AdminPage, fmt, msg } from './common';

const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.logout': 'Signed out',
  'auth.locked': 'Locked after failed sign-ins',
  'auth.register': 'Created own account',
  'auth.password_changed': 'Changed password',
  'admin.user_created': 'Created user',
  'admin.user_updated': 'Updated user',
  'admin.password_reset': 'Reset password',
  'admin.user_unlocked': 'Unlocked user',
  'admin.user_deleted': 'Deleted user',
  'admin.settings_updated': 'Changed settings',
  'admin.role_created': 'Created role',
  'admin.role_updated': 'Changed role permissions',
  'admin.role_deleted': 'Deleted role',
  'admin.integration_updated': 'Changed an integration',
  'admin.integration_key_removed': 'Removed an API key',
  'admin.integration_tested': 'Tested an integration',
  'self.account_deleted': 'Deleted own account',
  'cli.admin_created': 'Administrator created (server)',
  'cli.admin_reset': 'Administrator reset (server)',
};

export function AdminAudit() {
  return (
    <AdminPage title="Audit log" permission="audit.view">
      <AdminAuditBody />
    </AdminPage>
  );
}

function AdminAuditBody() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [data, setData] = useState<{ entries: AuditEntry[]; total: number; pageSize: number } | 'error'>();
  const load = useCallback(() => {
    adminApi
      .audit({ page, action })
      .then(setData)
      .catch(() => setData('error'));
  }, [page, action]);
  useEffect(load, [load]);
  const pages = data && data !== 'error' ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <>
      <form className="card form filters" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="audit-action">Event</label>
          <select
            id="audit-action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All events</option>
            {Object.entries(ACTION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </form>
      {data === undefined && <Spinner />}
      {data === 'error' && <ErrorBox message="Couldn't load the audit log." onRetry={load} />}
      {data && data !== 'error' && (
        <>
          {data.entries.length === 0 ? (
            <EmptyState title="No events." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <caption className="muted">{data.total} events, newest first</caption>
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">Who</th>
                    <th scope="col">What</th>
                    <th scope="col">Account</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.map((e) => (
                    <tr key={e.id}>
                      <td>{fmt(e.at)}</td>
                      <td>{e.actor}</td>
                      <td>
                        {ACTION_LABELS[e.action] ?? e.action}
                        {Object.keys(e.details).length > 0 && <span className="muted small"> {JSON.stringify(e.details)}</span>}
                      </td>
                      <td>{e.target ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <div className="actions">
              <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Newer
              </button>
              <span className="muted">
                Page {page} of {pages}
              </span>
              <button type="button" className="btn btn-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                Older
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function AdminSettingsPage() {
  return (
    <AdminPage title="Server settings" permission="settings.manage">
      <AdminSettingsPageBody />
    </AdminPage>
  );
}

function AdminSettingsPageBody() {
  const [settings, setSettings] = useState<AdminSettings | 'error'>();
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const load = useCallback(() => {
    adminApi
      .settings()
      .then((r) => setSettings(r.settings))
      .catch(() => setSettings('error'));
  }, []);
  useEffect(load, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!settings || settings === 'error') return;
    setError(undefined);
    setSaved(false);
    try {
      const { settings: s } = await adminApi.updateSettings({
        registrationOpen: settings.registrationOpen,
        aiDailyLimitPerUser: settings.aiDailyLimitPerUser,
        auditRetentionDays: settings.auditRetentionDays,
      });
      setSettings(s);
      setSaved(true);
    } catch (err) {
      setError(msg(err));
    }
  }

  return (
    <>
      {settings === undefined && <Spinner />}
      {settings === 'error' && <ErrorBox message="Couldn't load settings." onRetry={load} />}
      {settings && settings !== 'error' && (
        <form className="card form" onSubmit={(e) => void save(e)}>
          <label className="option">
            <input type="checkbox" checked={settings.registrationOpen} onChange={(e) => setSettings({ ...settings, registrationOpen: e.target.checked })} />
            <span>
              Allow people to create their own learner accounts
              <span className="muted small"> (off: only administrators create accounts)</span>
            </span>
          </label>
          <div className="field">
            <label htmlFor="set-ai">AI requests per learner per day</label>
            <input id="set-ai" type="number" inputMode="numeric" min={0} max={1000} value={settings.aiDailyLimitPerUser} onChange={(e) => setSettings({ ...settings, aiDailyLimitPerUser: Number(e.target.value) })} />
            <p className="muted small">0 turns AI help off for everyone. Controls cost and keeps use fair.</p>
          </div>
          <div className="field">
            <label htmlFor="set-audit">Keep the audit log for (days)</label>
            <input id="set-audit" type="number" inputMode="numeric" min={30} max={3650} value={settings.auditRetentionDays} onChange={(e) => setSettings({ ...settings, auditRetentionDays: Number(e.target.value) })} />
          </div>
          {error && <ErrorBox message={error} />}
          {saved && <p role="status">Settings saved.</p>}
          <button type="submit" className="btn">
            Save settings
          </button>
        </form>
      )}
    </>
  );
}
