# Administrator guide

**For:** school leaders, IT officers, account managers and anyone else with a staff role in BioMate. No technical knowledge needed.

| Guide | Covers |
|---|---|
| [Getting started](#getting-started) (below) | Your first sign-in and a tour of the admin console |
| [Users and classes](users-and-classes.md) | Adding learners and staff, class import, passwords, locking, disabling, deleting |
| [Roles and permissions](roles-and-permissions.md) | What each permission does, starter roles, creating roles, safety rules |
| [Integrations (API keys)](integrations.md) | Step by step: OpenAI, Khaya and YouTube keys, testing, switching off |
| [Settings, audit log and privacy](settings-audit-privacy.md) | Sign-up, AI limits, audit retention, data requests |

## Getting started

### 1. Your first sign-in

Someone gives you a **username** and a **temporary password**: the server operator for the first super administrator, otherwise another administrator.

1. Open BioMate and choose **Sign in** (or go to `/sign-in`).
2. Enter the username and temporary password.
3. BioMate asks you to **choose your own password**:
   - at least 15 characters (a few unrelated words work well, for example `mango river cloud lamp`)
   - not containing your username
   - not a password that has appeared in a known data breach (BioMate checks this safely)
4. You land on the first admin area your role allows.

Your password is yours alone. Nobody, including other administrators, can see it; they can only reset it.

### 2. A tour of the console

The tabs along the top show only the areas your role includes:

| Tab | What you do there |
|---|---|
| **Overview** | Numbers at a glance: learners, staff, who signed in this week, disabled accounts, AI requests today |
| **Users** | Find people, add a user or a whole class, open a person to manage them |
| **Roles & permissions** | Create roles by ticking permissions, see who has which role |
| **Integrations** | Add and test the API keys that switch on AI, translation and videos |
| **Audit log** | Who did what, and when: sign-ins, lockouts, every admin action |
| **Settings** | Self sign-up on or off, AI requests per learner per day, how long to keep the audit log |

If you open an area your role doesn't include, BioMate says so and offers a link to the areas you can use.

### 3. Setting up a new school: suggested order

1. **Integrations:** add the OpenAI key (and Khaya and YouTube if you have them). See [integrations.md](integrations.md).
2. **Settings:** choose the AI limit per learner (start with 20–40 a day) and whether learners may sign up themselves (usually **off** for schools).
3. **Roles:** review the starter roles; create any your school needs (for example "Class teacher").
4. **Staff:** add a second super administrator and your staff with their roles.
5. **Learners:** add classes from a list and print the password slips. See [users-and-classes.md](users-and-classes.md).
6. **Privacy:** read [settings-audit-privacy.md](settings-audit-privacy.md) and make sure guardian consent is in place before learners use their accounts.

### Staying safe

- Admin sessions end after **30 minutes** without activity (8 hours at most). Sign out on shared computers.
- Never share your password, or write API keys or passwords into chats or documents.
- If you think an account or key has been misused, disable the account or switch the integration off, then tell the server operator. The audit log shows what happened.
