// Overview and user management. Buttons appear only when the person's role allows the action.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ApiFailure, adminApi, can, type AdminStats, type CreatedUser, type User, type UserDetail } from '../../api/client';
import { useAuth } from '../../auth';
import { EmptyState, ErrorBox, Spinner } from '../../components/ui';
import { AdminPage, Credentials, adminHome, fmt, msg, useRoles } from './common';

export function AdminOverview() {
  const { user } = useAuth();
  // People without the overview permission go straight to the first area they can use.
  if (user && !can(user, 'dashboard.view')) {
    const home = adminHome(user);
    if (home && home !== '/admin') return <Navigate to={home} replace />;
  }
  return (
    <AdminPage title="Administration" permission="dashboard.view">
      <AdminOverviewBody />
    </AdminPage>
  );
}

function AdminOverviewBody() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | 'error'>();
  const load = useCallback(() => {
    adminApi.stats().then(setStats).catch(() => setStats('error'));
  }, []);
  useEffect(load, [load]);
  const tiles = stats && stats !== 'error'
    ? [
        [stats.users.learners, 'Learners'],
        [stats.users.staff, 'Staff'],
        [stats.users.active7d, 'Signed in this week'],
        [stats.users.disabled, 'Disabled'],
        [stats.aiRequestsToday, 'AI requests today'],
        [stats.aiDailyLimitPerUser, 'AI limit per learner/day'],
      ]
    : [];
  return (
    <>
      {stats === undefined && <Spinner />}
      {stats === 'error' && <ErrorBox message="Couldn't load the overview." onRetry={load} />}
      {tiles.length > 0 && (
        <>
          <ul className="admin-stats">
            {tiles.map(([value, label]) => (
              <li key={label} className="card admin-stat">
                <span className="admin-stat-value">{value}</span>
                <span className="muted">{label}</span>
              </li>
            ))}
          </ul>
          <div className="actions">
            {can(user, 'users.view') && (
              <Link className="btn" to="/admin/users">
                Manage users
              </Link>
            )}
            {can(user, 'integrations.manage') && (
              <Link className="btn btn-secondary" to="/admin/integrations">
                API keys and integrations
              </Link>
            )}
          </div>
        </>
      )}
    </>
  );
}

export function AdminUsers() {
  return (
    <AdminPage title="Users" permission="users.view">
      <AdminUsersBody />
    </AdminPage>
  );
}

function AdminUsersBody() {
  const { user: me } = useAuth();
  const { data: roleData } = useRoles();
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
  const roles = roleData && roleData !== 'error' ? roleData.roles : [];
  const mayCreate = can(me, 'users.create');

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
      {!created && mayCreate && (
        <div className="actions">
          <button type="button" className="btn" onClick={() => setMode(mode === 'one' ? 'none' : 'one')} aria-expanded={mode === 'one'}>
            Add a user
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setMode(mode === 'bulk' ? 'none' : 'bulk')} aria-expanded={mode === 'bulk'}>
            Add a class
          </button>
        </div>
      )}
      {mode === 'one' && !created && roleData && roleData !== 'error' && (
        <CreateUser
          roles={roles.filter((r) => roleData.assignable.includes(r.id))}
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
            <option value="staff">All staff</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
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
                      {u.username} · {u.roleName}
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

function CreateUser({ roles, onCreated }: { roles: { id: string; name: string; description: string }[]; onCreated: (c: CreatedUser) => void }) {
  const [form, setForm] = useState({ username: '', displayName: '', role: 'learner' });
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
  const chosen = roles.find((r) => r.id === form.role);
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
      <div className="field">
        <label htmlFor="new-role">Role</label>
        <select id="new-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} aria-describedby="new-role-help">
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <p id="new-role-help" className="muted small">
          {chosen?.description ?? ''} You can only give roles whose permissions you have yourself.
        </p>
      </div>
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
    <AdminPage title="User" permission="users.view">
      <AdminUserDetailBody />
    </AdminPage>
  );
}

function AdminUserDetailBody() {
  const { userId = '' } = useParams();
  const { user: me } = useAuth();
  const navigate = useNavigate();
  const { data: roleData } = useRoles();
  const [detail, setDetail] = useState<UserDetail | 'error' | 'missing'>();
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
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
        setRole(d.user.role);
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
  // Mirrors the server rule: you can manage only people whose permissions are within yours.
  const manageable = me?.role === 'admin' || (u.role !== 'admin' && u.permissions.every((p) => me?.permissions.includes(p)));
  const roles = roleData && roleData !== 'error' ? roleData.roles : [];
  const assignable = roleData && roleData !== 'error' ? roles.filter((r) => roleData.assignable.includes(r.id) || r.id === u.role) : [];
  const mayEdit = manageable && can(me, 'users.edit');
  const mayPasswords = manageable && can(me, 'users.passwords');
  const mayRole = manageable && !self && can(me, 'users.assign_roles');
  const mayDelete = manageable && !self && can(me, 'users.delete');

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
      {temp && <Credentials created={[{ user: u, temporaryPassword: temp }]} onClose={() => setTemp(undefined)} />}
      <section className="card">
        <h2>Account</h2>
        <dl className="facts">
          <dt>Username</dt>
          <dd>
            <code>{u.username}</code>
          </dd>
          <dt>Role</dt>
          <dd>{u.roleName}</dd>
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
      {u.isStaff && (
        <section className="card">
          <h2>Permissions from the {u.roleName} role</h2>
          <ul className="perm-summary">
            {u.permissions.map((p) => (
              <li key={p}>
                <code>{p}</code>
              </li>
            ))}
          </ul>
        </section>
      )}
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
      {!manageable && (
        <p className="muted">
          {u.displayName}&apos;s role has permissions you don&apos;t have, so you can view this account but not change it.
        </p>
      )}
      {(mayEdit || mayPasswords || mayRole) && (
        <section className="card form">
          <h2>Manage</h2>
          {mayEdit && (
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
          )}
          {mayRole && assignable.length > 0 && (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                const chosen = roles.find((r) => r.id === role);
                void act(() => adminApi.updateUser(u.id, { role }), `Role changed to ${chosen?.name ?? role}. They have been signed out so it applies at once.`);
              }}
            >
              <div className="field">
                <label htmlFor="ud-role">Role</label>
                <select id="ud-role" value={role} onChange={(e) => setRole(e.target.value)}>
                  {assignable.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-secondary" disabled={role === u.role}>
                Change role
              </button>
            </form>
          )}
          <div className="actions">
            {mayPasswords && (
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
            )}
            {mayPasswords && locked && (
              <button type="button" className="btn btn-secondary" onClick={() => void act(() => adminApi.unlock(u.id), 'Account unlocked.')}>
                Unlock
              </button>
            )}
            {mayEdit && !self && (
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
          </div>
        </section>
      )}
      {mayDelete && (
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
