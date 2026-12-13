// Shared pieces of the administration console. Every admin area declares the permission it needs;
// the navigation shows only the areas the signed-in person's role allows (ADR-0010). The API
// enforces the same permissions, so hiding is a convenience, not the security boundary.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ApiFailure, adminApi, can, friendlyMessage, type CreatedUser, type Permission, type RoleInfo, type User } from '../../api/client';
import { useAuth } from '../../auth';
import { EmptyState, PageHeader, Spinner } from '../../components/ui';

export const msg = (err: unknown) =>
  err instanceof ApiFailure && err.code !== 'internal' && err.code !== 'network' ? err.message : friendlyMessage(err);
export const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString() : '—');

/** Admin areas in navigation order, each with the permission that unlocks it. */
export const ADMIN_AREAS: { to: string; label: string; permission: Permission; end?: boolean }[] = [
  { to: '/admin', label: 'Overview', permission: 'dashboard.view', end: true },
  { to: '/admin/users', label: 'Users', permission: 'users.view' },
  { to: '/admin/roles', label: 'Roles & permissions', permission: 'roles.manage' },
  { to: '/admin/integrations', label: 'Integrations', permission: 'integrations.manage' },
  { to: '/admin/audit', label: 'Audit log', permission: 'audit.view' },
  { to: '/admin/settings', label: 'Settings', permission: 'settings.manage' },
];

/** Where a staff member lands: the first area their role allows. */
export function adminHome(user: User | null | undefined): string | null {
  return ADMIN_AREAS.find((a) => can(user, a.permission))?.to ?? null;
}

function AdminNav({ user }: { user: User }) {
  const areas = ADMIN_AREAS.filter((a) => can(user, a.permission));
  return (
    <nav className="tabs" aria-label="Administration">
      {areas.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Frame for an admin page: shows it only to people whose role grants `permission`. */
export function AdminPage({ title, permission, children }: { title: string; permission: Permission; children: ReactNode }) {
  const { user } = useAuth();
  if (user === undefined) return <Spinner />;
  if (!user || !can(user, permission)) {
    const home = adminHome(user);
    return (
      <>
        <PageHeader title={title} />
        <EmptyState title={user ? "Your role doesn't include this area." : 'Please sign in.'}>
          {user && home ? (
            <Link className="btn" to={home}>
              Go to the areas you can use
            </Link>
          ) : (
            <Link className="btn" to={user ? '/' : '/sign-in'}>
              {user ? 'Go home' : 'Sign in'}
            </Link>
          )}
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <PageHeader title={title} subtitle={`${user.displayName} · ${user.roleName}`} back={{ to: '/account', label: 'My account' }} />
      <AdminNav user={user} />
      {children}
    </>
  );
}

/** Loads all roles plus the ids the current person may assign. */
export function useRoles() {
  const [data, setData] = useState<{ roles: RoleInfo[]; assignable: string[] } | 'error'>();
  const load = useCallback(() => {
    adminApi
      .roles()
      .then(setData)
      .catch(() => setData('error'));
  }, []);
  useEffect(load, [load]);
  return { data, reload: load };
}

/** One-time display of generated passwords, with print support for handing slips to people. */
export function Credentials({ created, onClose }: { created: CreatedUser[]; onClose: () => void }) {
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
