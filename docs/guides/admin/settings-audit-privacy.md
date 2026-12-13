# Settings, audit log and privacy

## Server settings (`settings.manage`)

**Admin → Settings**

| Setting | What it does | Suggested |
|---|---|---|
| **Allow people to create their own learner accounts** | Shows a **Create account** page. People who sign up this way are always learners and must accept the privacy notice | **Off** for schools (staff create accounts and collect guardian consent) |
| **AI requests per learner per day** | Each learner's daily allowance for tutor questions, quizzes, explanations, identification and translation. 0 turns AI off for everyone. Failed requests don't count | 20–40 |
| **Keep the audit log for (days)** | Older audit entries are deleted automatically (30–3650) | 365 |

The server operator also sets a **server-wide** daily cap (`DAILY_AI_REQUEST_LIMIT`) as a final safety net.

## Audit log (`audit.view`)

**Admin → Audit log** lists, newest first:
- sign-ins, sign-outs and lockouts
- password changes
- every admin action: users created, updated, reset, unlocked or deleted; roles created, changed or deleted; settings changed; integration keys saved, removed or tested

Filter by event. Details show what changed (for example the role's permissions before and after) but **never** passwords or API keys.

Use it to answer "who disabled this account?", "when did this key change?" or "has anyone been trying to guess passwords?".

## Privacy: what administrators should know

BioMate is designed for learners who are minors, under Ghana's Data Protection Act, 2012 (Act 843). Full details for your data protection lead: [docs/PRIVACY.md](../../PRIVACY.md).

- **Guardian consent:** for accounts staff create, the school must collect consent from a parent or guardian through its enrolment process **before** the learner uses the account.
- **Minimal data:** BioMate stores a username, display name, role, settings and synced progress. There is no email, phone number, date of birth, location or photo of the learner.
- **Not stored:** tutor questions and answers, quiz prompts, photos for identification, text sent for translation.
- **Requests from learners or guardians:**

  | Request | How |
  |---|---|
  | "What do you hold about me?" | The learner uses **My account → Download my data** |
  | "Correct my name" | Edit the display name (`users.edit`) |
  | "Delete my data" | The learner uses **My account → Delete my account**, or staff delete the account (`users.delete`) |

- **Shared phones:** remind learners to **sign out**. Signing out also wipes their data from that phone.
- **Suspected breach:** switch off affected integrations or disable affected accounts, note what you saw in the audit log, and tell the server operator and your data protection lead straight away. The steps are in [PRIVACY.md](../../PRIVACY.md#breach-response).
