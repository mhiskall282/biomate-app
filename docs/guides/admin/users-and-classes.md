# Users and classes

**For:** staff whose role includes the **Users** permissions. Each action below names the permission it needs.

## Usernames

- 3–32 characters: lowercase letters, numbers, `.`, `-` and `_`, starting with a letter or number.
- Avoid full names, phone numbers or index numbers in usernames. A class prefix works well: `shs2b.ama`, `shs2b.kofi`.
- The **display name** is what people see (for example "Ama Mensah"); it can be changed later.

## Add one person (`users.create`)

1. **Users → Add a user.**
2. Enter the username and display name.
3. Choose the **role**. **Learner** is the default. Staff roles need `users.assign_roles`, and you can only choose roles whose permissions you have yourself.
4. **Create user.** BioMate shows a **temporary password once**. Give it to the person privately, or **Print slips**.
5. At first sign-in they must choose their own password.

## Add a whole class (`users.create`)

1. **Users → Add a class.**
2. Paste one learner per line in the form `username, Display Name`. Commas, tabs (straight from a spreadsheet) and semicolons all work. Lines starting with `#` are ignored.

   ```
   shs2b.ama, Ama Mensah
   shs2b.kofi, Kofi Boateng
   ```
3. **Create N learners.** Up to 200 at a time. If any line has a problem (a taken username, a duplicate, a bad character), **nobody** is created and BioMate tells you which row to fix.
4. **Print slips** and cut them out: one per learner, with username and temporary password.

Class import always creates **learners**. Give staff roles one at a time.

## Find people (`users.view`)

Search by username or name, and filter by **role** (or "All staff") and **status**. Open a person to see:
- their role and its permissions
- account status (active, disabled, locked, temporary password)
- created and last sign-in dates
- signed-in devices and AI requests today
- a **progress summary**: topics studied and secure, quizzes, saved trials, XP, last sync

Staff never see a learner's answers, questions to the tutor, or photos. BioMate doesn't store those.

## Help someone who can't sign in (`users.passwords`)

| Situation | What to do |
|---|---|
| Forgot password | Open the person → **Reset password** → give them the new temporary password. All their devices are signed out |
| "Too many failed attempts" | Open the person → **Unlock** (or wait 15 minutes). Locking follows 5 wrong passwords in a row |
| "This account is disabled" | Someone disabled it; **Enable account** (`users.edit`) if that was a mistake |

## Change details (`users.edit`, `users.assign_roles`)

- **Rename:** edit **Display name → Save name**.
- **Disable / enable:** **Disable account** signs the person out everywhere and blocks sign-in, but keeps their data. Use it for leavers, suspensions or a lost phone.
- **Change role:** pick a role → **Change role**. The person is signed out so the new role applies at once. See [roles-and-permissions.md](roles-and-permissions.md) for the rules (for example, you can't change your own role).

## Delete an account (`users.delete`)

**Delete account** permanently removes the account, its synced progress, sessions and usage counts. The audit log keeps the events but replaces the name with `[deleted user]`. Type the username to confirm. This **can't be undone**; disable instead if you may need the account again.

People can also delete their own account (and download their data) from **My account**.

## Protected people

You can view, but not change, anyone whose role has permissions you don't have. Only super administrators manage super administrators. BioMate always keeps at least one active super administrator.
