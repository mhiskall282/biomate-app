// Role-based access control (ADR-0010). Permissions are fixed in code; roles are data that
// administrators edit by ticking permissions. The super administrator role ('admin') always holds
// every permission, including ones added in future versions.

export const SUPER_ADMIN_ROLE = 'admin';
export const LEARNER_ROLE = 'learner';
export const SYSTEM_ROLES = new Set([SUPER_ADMIN_ROLE, LEARNER_ROLE]);

/** Grouped catalogue shown as ticked checkboxes in the role editor. Order is the display order. */
export const PERMISSION_GROUPS = Object.freeze([
  {
    id: 'dashboard',
    label: 'Dashboard',
    permissions: [{ id: 'dashboard.view', label: 'See the admin overview and statistics' }],
  },
  {
    id: 'users',
    label: 'Users',
    permissions: [
      { id: 'users.view', label: 'View users and their progress summary' },
      { id: 'users.create', label: 'Create users and import classes' },
      { id: 'users.edit', label: 'Rename, enable and disable users' },
      { id: 'users.passwords', label: 'Reset passwords and unlock accounts' },
      { id: 'users.assign_roles', label: "Change a user's role" },
      { id: 'users.delete', label: 'Delete users and all their data' },
    ],
  },
  {
    id: 'roles',
    label: 'Roles and permissions',
    permissions: [{ id: 'roles.manage', label: 'Create, edit and delete roles' }],
  },
  {
    id: 'audit',
    label: 'Audit',
    permissions: [{ id: 'audit.view', label: 'View the audit log' }],
  },
  {
    id: 'settings',
    label: 'Server settings',
    permissions: [{ id: 'settings.manage', label: 'Change sign-up, AI limits and audit retention' }],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    permissions: [{ id: 'integrations.manage', label: 'Add, test, switch off and remove AI and service API keys' }],
  },
]);

export const ALL_PERMISSIONS = Object.freeze(PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.id)));
const KNOWN = new Set(ALL_PERMISSIONS);

/** Every permission that acts on users needs to see them first. */
const IMPLIES = { 'users.create': ['users.view'], 'users.edit': ['users.view'], 'users.passwords': ['users.view'], 'users.assign_roles': ['users.view'], 'users.delete': ['users.view'] };

/** Filters to known permissions, adds implied ones, de-duplicates and sorts in catalogue order. */
export function normalisePermissions(list) {
  const set = new Set();
  for (const p of Array.isArray(list) ? list : []) {
    if (!KNOWN.has(p)) continue;
    set.add(p);
    for (const implied of IMPLIES[p] ?? []) set.add(implied);
  }
  return ALL_PERMISSIONS.filter((p) => set.has(p));
}

/** The effective permissions of a role. */
export function permissionsForRole(roleId, storedPermissions) {
  if (roleId === SUPER_ADMIN_ROLE) return [...ALL_PERMISSIONS];
  if (roleId === LEARNER_ROLE) return [];
  return normalisePermissions(storedPermissions);
}

export const hasPermission = (user, permission) => Boolean(user?.permissions?.includes(permission));
export const isSubset = (needed, held) => needed.every((p) => held.includes(p));

/** Starter roles for a typical school or small organisation. Administrators can edit or delete them. */
export const DEFAULT_ROLES = Object.freeze([
  {
    id: 'administrator',
    name: 'Administrator',
    description: 'Runs the platform day to day: users, roles, settings and the audit log. Cannot manage API keys.',
    permissions: ALL_PERMISSIONS.filter((p) => p !== 'integrations.manage'),
  },
  {
    id: 'account_manager',
    name: 'Account manager',
    description: 'Creates learner accounts and classes, renames, enables, disables and resets passwords.',
    permissions: ['dashboard.view', 'users.view', 'users.create', 'users.edit', 'users.passwords'],
  },
  {
    id: 'support',
    name: 'Support',
    description: 'Helps people who are locked out: resets passwords, unlocks accounts and reads the audit log.',
    permissions: ['dashboard.view', 'users.view', 'users.passwords', 'audit.view'],
  },
  {
    id: 'auditor',
    name: 'Auditor',
    description: 'Read-only oversight: sees the overview, users and the audit log, and changes nothing.',
    permissions: ['dashboard.view', 'users.view', 'audit.view'],
  },
]);
