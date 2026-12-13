// Administration console (admin role only; the API enforces this too).
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import {
  ApiFailure,
  adminApi,
  friendlyMessage,
  type AdminSettings,
  type AdminStats,
  type AuditEntry,
  type CreatedUser,
  type Role,
  type User,
  type UserDetail,
} from '../api/client';
import { useAuth } from '../auth';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';

const msg = (err: unknown) => (err instanceof ApiFailure && err.code !== 'internal' && err.code !== 'network' ? err.message : friendlyMessage(err));
const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString() : '—');

function AdminNav() {
  const tabs = [
    { to: '/admin', label: 'Overview', end: true },
    { to: '/admin/users', label: 'Users', end: false },
    { to: '/admin/audit', label: 'Audit log', end: false },
    { to: '/admin/settings', label: 'Settings', end: false },
  ];
  return (
    <nav className="tabs" aria-label="Administration">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Wraps admin pages: only administrators see them. */
function AdminOnly({ title, children }: { title: string; children: React.ReactNode }) {
  const { user } = useAuth();
  if (user === undefined) return <Spinner />;
  if (!user || user.role !== 'admin') {
    return (
      <>
        <PageHeader title={title} />
        <EmptyState title="Administrators only.">
          <Link className="btn" to={user ? '/' : '/sign-in'}>
            {user ? 'Go home' : 'Sign in'}
          </Link>
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <PageHeader title={title} back={{ to: '/account', label: 'My account' }} />
      <AdminNav />
      {children}
    </>
  );
}

/** One-time display of generated passwords, with print support for handing slips to learners. */
function Credentials({ created, onClose }: { created: CreatedUser[]; onClose: () => void }) {
  return (
    <section className="card credentials" aria-labelledby="cred-h" role="region">
      <h2 id="cred-h">Temporary passwords: shown once</h2>
      <p className="muted no-print">
        Give each person their username and temporary password privately. They must choose a new password when they first sign in. BioMate does not
        keep these passwords. If one is lost, reset the password.
      </p>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Username</th>
            <th scope="col">Temporary password</th>
          </tr>
        </thead>
        <tbody>
          {created.map((c) => (
            <tr key={c.user.id}>
              <td>{c.user.displayName}</td>
              <td>
                <code>{c.user.username}</code>
              </td>
              <td>
                <code>{c.temporaryPassword}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="actions no-print">
        <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
          Print slips
        </button>
        <button type="button" className="btn" onClick={onClose}>
          I&apos;ve recorded them
        </button>
      </div>
    </section>
  );
}

export function AdminOverview() {
  return (
    <AdminOnly title="Administration">
      <AdminOverviewBody />
    </AdminOnly>
  );
}

function AdminOverviewBody() {
  const [stats, setStats] = useState<AdminStats | 'error'>();
  const load = useCallback(() => {
    adminApi.stats().then(setStats).catch(() => setStats('error'));
  }, []);
  useEffect(load, [load]);
  return (
    <>
      {stats === undefined && <Spinner />}
      {stats === 'error' && <ErrorBox message="Couldn't load the overview." onRetry={load} />}
      {stats && stats !== 'error' && (
        <>
          <ul className="admin-stats">
            <li className="card admin-stat">
              <span className="admin-stat-value">{stats.users.learners}</span>
              <span className="muted">Learners</span>
            </li>
            <li className="card admin-stat">
              <span className="admin-stat-value">{stats.users.admins}</span>
              <span className="muted">Administrators</span>
            </li>
            <li className="card admin-stat">
              <span className="admin-stat-value">{stats.users.active7d}</span>
              <span className="muted">Signed in this week</span>
            </li>
            <li className="card admin-stat">
              <span className="admin-stat-value">{stats.users.disabled}</span>
              <span className="muted">Disabled</span>
            </li>
            <li className="card admin-stat">
              <span className="admin-stat-value">{stats.aiRequestsToday}</span>
              <span className="muted">AI requests today</span>
            </li>
            <li className="card admin-stat">
              <span className="admin-stat-value">{stats.aiDailyLimitPerUser}</span>
              <span className="muted">AI limit per learner/day</span>
            </li>
          </ul>
          <div className="actions">
            <Link className="btn" to="/admin/users">
              Manage users
            </Link>
          </div>
        </>
      )}
    </>
  );
}

export function AdminUsers() {
  return (
    <AdminOnly title="Users">
      <AdminUsersBody />
    </AdminOnly>
  );
}

function AdminUsersBody() {
  const [query, setQuery] = useState({ search: '', role: '', status: '', page: 1 });
  const [data, setData] = useState<{ users: User[]; total: number; pageSize: number } | 'error'>();
  const [created, setCreated] = useState<CreatedUser[]>();
  const [mode, setMode] = useState<'none' | 'one' | 'bulk'>('none');

  const load = useCallback(() => {
    adminApi
      .users(query)
      .then((r) => setData(r))
      .catch(() => setData('error'));
  }, [query]);
  useEffect(load, [load]);

  const pages = data && data !== 'error' ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      {created && (
        <Credentials
          created={created}
          onClose={() => {
            setCreated(undefined);
            load();
          }}
        />
      )}
      {!created && (
        <div className="actions">
          <button type="button" className="btn" onClick={() => setMode(mode === 'one' ? 'none' : 'one')} aria-expanded={mode === 'one'}>
            Add a user
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setMode(mode === 'bulk' ? 'none' : 'bulk')} aria-expanded={mode === 'bulk'}>
            Add a class
          </button>
        </div>
      )}
      {mode === 'one' && !created && (
        <CreateUser
          onCreated={(c) => {
            setCreated([c]);
            setMode('none');
          }}
        />
      )}
      {mode === 'bulk' && !created && (
        <BulkCreate
          onCreated={(c) => {
            setCreated(c);
            setMode('none');
          }}
        />
      )}

      <form className="card form filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="u-search">Search</label>
          <input id="u-search" type="search" value={query.search} onChange={(e) => setQuery({ ...query, search: e.target.value, page: 1 })} placeholder="Username or name" maxLength={64} />
        </div>
        <div className="field">
          <label htmlFor="u-role">Role</label>
          <select id="u-role" value={query.role} onChange={(e) => setQuery({ ...query, role: e.target.value, page: 1 })}>
            <option value="">All</option>
            <option value="learner">Learners</option>
            <option value="admin">Administrators</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="u-status">Status</label>
          <select id="u-status" value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
      </form>

      {data === undefined && <Spinner />}
      {data === 'error' && <ErrorBox message="Couldn't load users." onRetry={load} />}
      {data && data !== 'error' && (
        <>
          <p className="muted" aria-live="polite">
            {data.total} {data.total === 1 ? 'user' : 'users'}
          </p>
          {data.users.length === 0 ? (
            <EmptyState title="No users match." />
          ) : (
            <ul className="cards">
              {data.users.map((u) => (
                <li key={u.id}>
                  <Link className="card card-link user-row" to={`/admin/users/${u.id}`}>
                    <strong>{u.displayName}</strong>
                    <span className="muted">
                      {u.username} · {u.role === 'admin' ? 'Administrator' : 'Learner'}
                      {u.status === 'disabled' && ' · Disabled'}
                      {u.mustChangePassword && ' · Temporary password'}
                      {u.lockedUntil && new Date(u.lockedUntil) > new Date() && ' · Locked'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <div className="actions">
              <button type="button" className="btn btn-secondary" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>
                Previous
              </button>
              <span className="muted">
                Page {query.page} of {pages}
              </span>
              <button type="button" className="btn btn-secondary" disabled={query.page >= pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function CreateUser({ onCreated }: { onCreated: (c: CreatedUser) => void }) {
  const [form, setForm] = useState({ username: '', displayName: '', role: 'learner' as Role });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      onCreated(await adminApi.createUser(form));
    } catch (err) {
      setError(msg(err));
      setBusy(false);
    }
  }
  return (
    <form className="card form" onSubmit={(e) => void submit(e)} aria-label="Add a user">
      <h2>Add a user</h2>
      <div className="field">
        <label htmlFor="new-username">Username</label>
        <input id="new-username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoCapitalize="none" spellCheck={false} maxLength={32} required />
      </div>
      <div className="field">
        <label htmlFor="new-name">Display name</label>
        <input id="new-name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} maxLength={60} />
      </div>
      <fieldset>
        <legend>Role</legend>
        <label className="option">
          <input type="radio" name="new-role" checked={form.role === 'learner'} onChange={() => setForm({ ...form, role: 'learner' })} /> Learner
        </label>
        <label className="option">
          <input type="radio" name="new-role" checked={form.role === 'admin'} onChange={() => setForm({ ...form, role: 'admin' })} /> Administrator
        </label>
      </fieldset>
      <p className="muted small">BioMate generates a temporary password. The user must change it when they first sign in.</p>
      {error && <ErrorBox message={error} />}
      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Creating…' : 'Create user'}
      </button>
    </form>
  );
}

/** Parses "username, Display Name" lines. */
export function parseClassList(text: string): { username: string; displayName?: string }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => {
      const [username = '', ...rest] = l.split(/[,\t;]/);
      const displayName = rest.join(' ').trim();
      return { username: username.trim(), ...(displayName ? { displayName } : {}) };
    });
}

function BulkCreate({ onCreated }: { onCreated: (c: CreatedUser[]) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const rows = parseClassList(text);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      onCreated((await adminApi.bulkCreate(rows)).created);
    } catch (err) {
      setError(msg(err));
      setBusy(false);
    }
  }
  return (
    <form className="card form" onSubmit={(e) => void submit(e)} aria-label="Add a class">
      <h2>Add a class</h2>
      <div className="field">
        <label htmlFor="bulk-list">One learner per line: username, display name</label>
        <textarea id="bulk-list" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'jss2b.ama, Ama Mensah\njss2b.kofi, Kofi Boateng'} spellCheck={false} />
      </div>
      <p className="muted small">
        Up to 200 learners at a time. If any line has a problem, nobody is created, so you can fix it and try again.
      </p>
      {error && <ErrorBox message={error} />}
      <button type="submit" className="btn" disabled={busy || rows.length === 0}>
        {busy ? 'Creating…' : `Create ${rows.length} ${rows.length === 1 ? 'learner' : 'learners'}`}
      </button>
    </form>
  );
}

export function AdminUserDetail() {
  return (
    <AdminOnly title="User">
      <AdminUserDetailBody />
    </AdminOnly>
  );
}

function AdminUserDetailBody() {
  const { userId = '' } = useParams();
  const { user: me } = useAuth();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<UserDetail | 'error' | 'missing'>();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [temp, setTemp] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState('');

  const load = useCallback(() => {
    adminApi
      .user(userId)
      .then((d) => {
        setDetail(d);
        setName(d.user.displayName);
      })
      .catch((err: unknown) => setDetail(err instanceof ApiFailure && err.code === 'not_found' ? 'missing' : 'error'));
  }, [userId]);
  useEffect(load, [load]);

  async function act(fn: () => Promise<unknown>, done: string) {
    setError(undefined);
    setNotice(undefined);
    try {
      await fn();
      setNotice(done);
      load();
    } catch (err) {
      setError(msg(err));
    }
  }

  if (detail === undefined) return <Spinner />;
  if (detail === 'missing') return <EmptyState title="That user doesn't exist (it may have been deleted)." />;
  if (detail === 'error') return <ErrorBox message="Couldn't load this user." onRetry={load} />;

  const u = detail.user;
  const self = me?.id === u.id;
  const locked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date());

  return (
    <>
      <h2 className="user-title">{u.displayName}</h2>
      <p>
        <Link to="/admin/users">← All users</Link>
      </p>
      {error && <ErrorBox message={error} />}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {temp && (
        <Credentials
          created={[{ user: u, temporaryPassword: temp }]}
          onClose={() => setTemp(undefined)}
        />
      )}
      <section className="card">
        <h2>Account</h2>
        <dl className="facts">
          <dt>Username</dt>
          <dd>
            <code>{u.username}</code>
          </dd>
          <dt>Role</dt>
          <dd>{u.role === 'admin' ? 'Administrator' : 'Learner'}</dd>
          <dt>Status</dt>
          <dd>
            {u.status === 'active' ? 'Active' : 'Disabled'}
            {locked && ' (locked after failed sign-ins)'}
            {u.mustChangePassword && ' (temporary password)'}
          </dd>
          <dt>Created</dt>
          <dd>{fmt(u.createdAt)}</dd>
          <dt>Last sign-in</dt>
          <dd>{fmt(u.lastLoginAt)}</dd>
          <dt>Signed-in devices</dt>
          <dd>{detail.activeSessions}</dd>
          <dt>AI requests today</dt>
          <dd>{detail.aiRequestsToday}</dd>
          <dt>Privacy consent</dt>
          <dd>{u.consentAt ? `Given ${fmt(u.consentAt)}` : 'Recorded by the school'}</dd>
        </dl>
      </section>
      <section className="card">
        <h2>Progress</h2>
        <dl className="facts">
          <dt>Topics studied</dt>
          <dd>{detail.progress.topicsStudied}</dd>
          <dt>Topics secure</dt>
          <dd>{detail.progress.topicsSecure}</dd>
          <dt>Quizzes completed</dt>
          <dd>{detail.progress.quizzesCompleted}</dd>
          <dt>Saved trials</dt>
          <dd>{detail.progress.trialsSaved}</dd>
          <dt>XP</dt>
          <dd>{detail.progress.totalXp}</dd>
          <dt>Last synced</dt>
          <dd>{fmt(detail.progress.lastSync)}</dd>
        </dl>
      </section>
      <section className="card form">
        <h2>Manage</h2>
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void act(() => adminApi.updateUser(u.id, { displayName: name }), 'Name saved.');
          }}
        >
          <div className="field">
            <label htmlFor="ud-name">Display name</label>
            <input id="ud-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </div>
          <button type="submit" className="btn btn-secondary">
            Save name
          </button>
        </form>
        <div className="actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setError(undefined);
              adminApi
                .resetPassword(u.id)
                .then((r) => {
                  setTemp(r.temporaryPassword);
                  load();
                })
                .catch((err: unknown) => setError(msg(err)));
            }}
          >
            Reset password
          </button>
          {locked && (
            <button type="button" className="btn btn-secondary" onClick={() => void act(() => adminApi.unlock(u.id), 'Account unlocked.')}>
              Unlock
            </button>
          )}
          {!self && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                void act(
                  () => adminApi.updateUser(u.id, { status: u.status === 'active' ? 'disabled' : 'active' }),
                  u.status === 'active' ? 'Account disabled and signed out everywhere.' : 'Account enabled.',
                )
              }
            >
              {u.status === 'active' ? 'Disable account' : 'Enable account'}
            </button>
          )}
          {!self && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                void act(
                  () => adminApi.updateUser(u.id, { role: u.role === 'admin' ? 'learner' : 'admin' }),
                  u.role === 'admin' ? 'Now a learner.' : 'Now an administrator.',
                )
              }
            >
              {u.role === 'admin' ? 'Make learner' : 'Make administrator'}
            </button>
          )}
        </div>
      </section>
      {!self && (
        <section className="card form danger-zone">
          <h2>Delete account</h2>
          <p>
            Permanently deletes this account, its synced progress and sessions. Its name is removed from the audit log. This can&apos;t be undone.
          </p>
          <div className="field">
            <label htmlFor="ud-confirm">
              Type <code>{u.username}</code> to confirm
            </label>
            <input id="ud-confirm" value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} autoCapitalize="none" spellCheck={false} />
          </div>
          <button
            type="button"
            className="btn btn-danger"
            disabled={confirmDelete !== u.username}
            onClick={() => {
              setError(undefined);
              adminApi
                .deleteUser(u.id)
                .then(() => navigate('/admin/users', { replace: true }))
                .catch((err: unknown) => setError(msg(err)));
            }}
          >
            Delete permanently
          </button>
        </section>
      )}
    </>
  );
}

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
  'self.account_deleted': 'Deleted own account',
  'cli.admin_created': 'Administrator created (server)',
  'cli.admin_reset': 'Administrator reset (server)',
};

export function AdminAudit() {
  return (
    <AdminOnly title="Audit log">
      <AdminAuditBody />
    </AdminOnly>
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
    <AdminOnly title="Server settings">
      <AdminSettingsPageBody />
    </AdminOnly>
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
