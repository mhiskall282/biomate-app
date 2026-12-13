// Roles & permissions: create roles by ticking grouped permissions (ADR-0010).
// Permissions you don't hold yourself are shown but can't be ticked: the server enforces the same rule.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiFailure, adminApi, type Permission, type PermissionGroup, type RoleInfo } from '../../api/client';
import { useAuth } from '../../auth';
import { EmptyState, ErrorBox, Spinner } from '../../components/ui';
import { AdminPage, msg, useRoles } from './common';

export function AdminRoles() {
  return (
    <AdminPage title="Roles & permissions" permission="roles.manage">
      <RolesList />
    </AdminPage>
  );
}

function RolesList() {
  const { data, reload } = useRoles();
  if (data === undefined) return <Spinner />;
  if (data === 'error') return <ErrorBox message="Couldn't load roles." onRetry={reload} />;
  return (
    <>
      <p className="muted">
        A role is a named set of permissions. Give each person the smallest role that lets them do their job. Changes to a role apply to everyone in it
        straight away.
      </p>
      <div className="actions">
        <Link className="btn" to="/admin/roles/new">
          Create a role
        </Link>
      </div>
      <ul className="cards">
        {data.roles.map((r) => (
          <li key={r.id}>
            <Link className="card card-link user-row" to={`/admin/roles/${r.id}`}>
              <strong>
                {r.name}
                {r.system && <span className="muted small"> · built in</span>}
              </strong>
              <span className="muted">{r.description}</span>
              <span className="muted small">
                {r.userCount ?? 0} {r.userCount === 1 ? 'person' : 'people'} · {r.id === 'admin' ? 'every permission' : `${r.permissions.length} permissions`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AdminRoleEditor() {
  const { roleId } = useParams();
  return (
    <AdminPage title={roleId ? 'Edit role' : 'Create a role'} permission="roles.manage">
      <RoleEditor key={roleId ?? 'new'} roleId={roleId} />
    </AdminPage>
  );
}

/** A group heading checkbox that ticks or clears the whole group, showing "mixed" when partly ticked. */
function GroupToggle({ group, selected, allowed, onChange, disabled }: {
  group: PermissionGroup;
  selected: Set<Permission>;
  allowed: Set<Permission>;
  onChange: (ids: Permission[], on: boolean) => void;
  disabled: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const ids = group.permissions.map((p) => p.id).filter((id) => allowed.has(id));
  const count = ids.filter((id) => selected.has(id)).length;
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = count > 0 && count < ids.length;
  }, [count, ids.length]);
  return (
    <label className="option perm-group-toggle">
      <input
        ref={ref}
        type="checkbox"
        checked={ids.length > 0 && count === ids.length}
        disabled={disabled || ids.length === 0}
        onChange={(e) => onChange(ids, e.target.checked)}
      />
      <span>
        <strong>{group.label}</strong>
        <span className="muted small"> · select all</span>
      </span>
    </label>
  );
}

function RoleEditor({ roleId }: { roleId?: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<PermissionGroup[] | 'error'>();
  const [role, setRole] = useState<RoleInfo | 'missing' | 'error'>();
  const [form, setForm] = useState({ name: '', description: '' });
  const [selected, setSelected] = useState<Set<Permission>>(new Set());
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(() => {
    adminApi
      .permissions()
      .then((r) => setGroups(r.groups))
      .catch(() => setGroups('error'));
    if (roleId) {
      adminApi
        .role(roleId)
        .then(({ role: r }) => {
          setRole(r);
          setForm({ name: r.name, description: r.description });
          setSelected(new Set(r.permissions));
        })
        .catch((err: unknown) => setRole(err instanceof ApiFailure && err.code === 'not_found' ? 'missing' : 'error'));
    }
  }, [roleId]);
  useEffect(load, [load]);

  if (groups === undefined || (roleId && role === undefined)) return <Spinner />;
  if (groups === 'error' || role === 'error') return <ErrorBox message="Couldn't load this role." onRetry={load} />;
  if (role === 'missing') return <EmptyState title="That role doesn't exist (it may have been deleted)." />;

  const allowed = new Set<Permission>(user?.permissions ?? []);
  const existing = role;
  const readOnlyReason = existing?.system
    ? `The ${existing.name} role is built in and can't be changed.`
    : existing && user?.role === existing.id
      ? "You can't change the role you are in. Ask another administrator."
      : existing && !existing.permissions.every((p) => allowed.has(p))
        ? 'This role has permissions you do not have, so you cannot edit it.'
        : undefined;
  const readOnly = Boolean(readOnlyReason);

  function toggle(ids: Permission[], on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      // Acting on users needs seeing them: keep users.view while any users.* permission is ticked.
      if ([...next].some((p) => p.startsWith('users.') && p !== 'users.view')) next.add('users.view');
      return next;
    });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    const body = { name: form.name, description: form.description, permissions: [...selected] };
    try {
      if (existing) {
        const { role: r } = await adminApi.updateRole(existing.id, body);
        setRole(r);
        setSelected(new Set(r.permissions));
        setNotice('Role saved. Everyone with this role has the new permissions now.');
      } else {
        const { role: r } = await adminApi.createRole(body);
        navigate(`/admin/roles/${r.id}`, { replace: true });
      }
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!existing) return;
    setError(undefined);
    try {
      await adminApi.deleteRole(existing.id);
      navigate('/admin/roles', { replace: true });
    } catch (err) {
      setError(msg(err));
    }
  }

  return (
    <>
      <p>
        <Link to="/admin/roles">← All roles</Link>
      </p>
      {readOnlyReason && <p className="notice">{readOnlyReason}</p>}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <form className="card form" onSubmit={(e) => void save(e)} aria-label={existing ? `Edit ${existing.name}` : 'Create a role'}>
        <div className="field">
          <label htmlFor="role-name">Role name</label>
          <input id="role-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} required disabled={readOnly} />
        </div>
        <div className="field">
          <label htmlFor="role-desc">What this role is for</label>
          <input id="role-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} disabled={readOnly} />
        </div>
        <h2>Permissions</h2>
        {existing?.id === 'admin' ? (
          <p className="muted">Super administrators always have every permission, including new ones added in future versions.</p>
        ) : (
          <div className="perm-groups">
            {groups.map((g) => (
              <fieldset key={g.id} className="perm-group">
                <legend className="sr-only">{g.label}</legend>
                <GroupToggle group={g} selected={selected} allowed={allowed} onChange={toggle} disabled={readOnly} />
                {g.permissions.map((p) => (
                  <label key={p.id} className="option perm-item">
                    <input
                      type="checkbox"
                      checked={selected.has(p.id)}
                      disabled={readOnly || !allowed.has(p.id)}
                      onChange={(e) => toggle([p.id], e.target.checked)}
                    />
                    <span>
                      {p.label}
                      {!allowed.has(p.id) && <span className="muted small"> (you don&apos;t have this permission)</span>}
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        )}
        {error && <ErrorBox message={error} />}
        {!readOnly && (
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Saving…' : existing ? 'Save role' : 'Create role'}
          </button>
        )}
      </form>
      {existing && !readOnly && (
        <section className="card form danger-zone">
          <h2>Delete role</h2>
          <p>
            {existing.userCount ? `${existing.userCount} ${existing.userCount === 1 ? 'person has' : 'people have'} this role. Give them another role first.` : 'Nobody has this role.'}
          </p>
          <label className="option">
            <input type="checkbox" checked={confirmDelete} onChange={(e) => setConfirmDelete(e.target.checked)} />
            <span>I understand this can&apos;t be undone</span>
          </label>
          <button type="button" className="btn btn-danger" disabled={!confirmDelete} onClick={() => void remove()}>
            Delete role
          </button>
        </section>
      )}
    </>
  );
}
