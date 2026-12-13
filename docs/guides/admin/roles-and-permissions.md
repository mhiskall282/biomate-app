# Roles and permissions

**For:** people with **"Create, edit and delete roles"** (`roles.manage`), and anyone who wants to know what their own role allows.

BioMate works like a small tech company's admin console. Every person has exactly **one role**. A role is a named set of **permissions** that you tick in a list. A person sees only the admin areas their role allows, and the server refuses everything else even if someone types the address directly.

## The permissions

Permissions are grouped as they appear in the role editor. Ticking a group's **select all** box ticks every permission in that group.

| Group | Permission | Unlocks |
|---|---|---|
| Dashboard | `dashboard.view`: See the admin overview and statistics | **Overview** tab |
| Users | `users.view`: View users and their progress summary | **Users** tab (read only) |
| | `users.create`: Create users and import classes | **Add a user**, **Add a class** |
| | `users.edit`: Rename, enable and disable users | Name, **Disable/Enable account** |
| | `users.passwords`: Reset passwords and unlock accounts | **Reset password**, **Unlock** |
| | `users.assign_roles`: Change a user's role | Role picker on a user; creating staff accounts |
| | `users.delete`: Delete users and all their data | **Delete account** |
| Roles and permissions | `roles.manage`: Create, edit and delete roles | **Roles & permissions** tab |
| Audit | `audit.view`: View the audit log | **Audit log** tab |
| Server settings | `settings.manage`: Change sign-up, AI limits and audit retention | **Settings** tab |
| Integrations | `integrations.manage`: Add, test, switch off and remove AI and service API keys | **Integrations** tab |

Any permission that acts on users automatically includes **View users**.

## Built-in and starter roles

| Role | Can be changed? | Permissions |
|---|---|---|
| **Super administrator** | No (built in) | Everything, including permissions added in future versions. Only super administrators can create or manage other super administrators |
| **Learner** | No (built in) | None: uses BioMate to learn |
| **Administrator** | Yes | Everything except Integrations (API keys) |
| **Account manager** | Yes | Overview, view, create and edit users, reset passwords |
| **Support** | Yes | Overview, view users, reset passwords and unlock, audit log |
| **Auditor** | Yes | Overview, view users, audit log: read only |

The four starter roles are created once when BioMate is installed. You can rename, change or delete them; deleted starter roles don't come back.

## Create a role

1. **Admin → Roles & permissions → Create a role.**
2. Give it a clear **name** (for example "Class teacher") and say **what it's for**.
3. Tick the permissions it needs, and no more.
4. Select **Create role**. Then give it to people: **Users → (person) → Role → Change role**, or choose it in **Add a user**.

Changing a role's permissions applies to everyone in it **at once**. Changing a *person's* role signs them out, so they start again with the new role.

### Recipes

| You want | Tick |
|---|---|
| A teacher who helps learners who forgot their password | Reset passwords and unlock accounts (View users is added automatically) |
| Someone who enrols new classes each term | Create users and import classes, Rename/enable/disable users |
| A head of department who checks activity but changes nothing | See the admin overview, View users, View the audit log |
| An IT officer who manages API keys only | Add, test, switch off and remove API keys |

## Safety rules (enforced by the server)

These rules stop anyone from giving themselves more power than they were given:

1. **You can only give what you have.** You can't tick a permission you don't hold yourself. Such boxes are greyed out with "(you don't have this permission)".
2. **You can't edit your own role.** Ask another administrator.
3. **You can't edit or delete a role, or manage a person, with more permissions than you.** You can still *see* them.
4. **Only super administrators** can give or take away the Super administrator role.
5. **There is always at least one active super administrator.** You can't demote, disable or delete yourself, and a super administrator can't delete their own account if they're the last one.
6. **Built-in roles can't be changed or deleted.** A role still assigned to someone can't be deleted: move those people to another role first.
7. Staff (anyone with at least one permission) get the shorter admin session: signed out after 30 minutes idle, 8 hours at most.

Every role change is recorded in the audit log, including the permissions before and after.

## Good practice

- **Least privilege:** give the smallest role that does the job, and review roles each term.
- Keep **two** super administrators (so one can recover the other), and no more than you need.
- Use the **Auditor** role for inspectors and leadership who need visibility without the ability to change things.
- When someone leaves, **disable** their account first (it signs them out everywhere), then delete it if your retention policy says so.
