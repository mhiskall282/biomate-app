# API reference (v1)

Base path `/v1`. Current version: **1.2.0** (`GET /v1/system/status` → `apiVersion`). JSON in, JSON out. Additive changes stay in v1; breaking changes get `/v2`.

## Conventions

- **Authentication:** an HttpOnly session cookie set by `POST /v1/auth/login` (`biomate_session`, or `__Host-biomate_session` over HTTPS). There are no bearer tokens.
- **CSRF:** state-changing requests must be same-origin. The server checks `Sec-Fetch-Site` and `Origin` (or `PUBLIC_ORIGIN`) and requires `Content-Type: application/json` for bodies.
- **Errors:** `{ "error": { "code": "snake_case", "message": "Human-readable.", "details"?: … } }`. The client maps codes to friendly text (`web/src/api/client.ts`).
- **Caching:** account and admin responses send `Cache-Control: no-store`.
- **Temporary passwords:** while `mustChangePassword` is true, everything except `/v1/auth/*`, `GET /v1/me` and `POST /v1/me/password` returns `403 password_change_required`.

| Status / code | Meaning |
|---|---|
| 400 `bad_request`, `weak_password`, `invalid_credentials` (on password checks) | Invalid input |
| 401 `unauthenticated` / `invalid_credentials` | Not signed in / wrong username or password |
| 403 `forbidden` | Signed in, but the role lacks the permission or a safety rule refuses |
| 403 `account_disabled`, `password_change_required` | — |
| 404 `not_found` | — |
| 409 `username_taken`, `role_exists`, `role_in_use`, `last_admin` | Conflicts |
| 413 `payload_too_large`, 415 `unsupported_media_type` | — |
| 423 `account_locked` | 5 failed sign-ins; 15 minutes |
| 429 `rate_limited`, `daily_limit` | Per-IP limit / per-user or global AI quota |
| 502 `upstream_unavailable` | Provider failed |
| 503 `ai_not_configured`, `translation_not_configured`, `videos_not_configured` | No key, or switched off by an admin |
| 503 `ai_out_of_credit`, `translation_out_of_credit`, `videos_out_of_credit` | Provider account has no credit or quota |
| 503 `encryption_not_configured` | Server can't store dashboard keys (`SETTINGS_ENCRYPTION_KEY` unset) |

## User object

```json
{
  "id": "uuid", "username": "ama", "displayName": "Ama Mensah",
  "role": "account_manager", "roleName": "Account manager",
  "permissions": ["dashboard.view", "users.view", "users.create", "users.edit", "users.passwords"],
  "isStaff": true, "status": "active", "mustChangePassword": false,
  "settings": { "textSize": "normal", "highContrast": false },
  "guardianConsent": false, "consentAt": null,
  "createdAt": "…", "updatedAt": "…", "lastLoginAt": "…", "lockedUntil": null
}
```

## Public

| Method and path | Description |
|---|---|
| `GET /health` (no `/v1`) | `{ status, database, features: { ai, translate, videos } }`; 503 if the database is down |
| `GET /v1/system/status` | `{ apiVersion, registrationOpen, features, languages }` |
| `GET /v1/videos?q=` | Video suggestions (IP-limited, cached 24 h) → `{ items: [{ videoId, title, channel, thumbnail }] }` |

## Auth: `/v1/auth`

| Method and path | Body | Response |
|---|---|---|
| `POST /login` | `{ username, password }` | `{ user }` + session cookie |
| `POST /register` | `{ username, password, displayName?, consent: true, guardianConsent? }` | 201 `{ user }` (only when an admin enabled sign-up; always a learner) |
| `POST /logout` | — | 204 |
| `GET /session` | — | `{ user }` or `{ user: null }` (always 200) |

## Me: `/v1/me` (signed in)

| Method and path | Body | Response |
|---|---|---|
| `GET /` | — | `{ user }` |
| `POST /password` | `{ currentPassword, newPassword }` | 204; other sessions ended |
| `PATCH /` | `{ displayName?, settings?: { textSize?, highContrast? } }` | `{ user }` |
| `GET /sessions` | — | `{ sessions: [{ id, current, createdAt, lastSeenAt, expiresAt, device }] }` |
| `DELETE /sessions/:id` | — | 204 |
| `GET /export` | — | JSON download of all personal data |
| `POST /delete` | `{ password }` | 204; account and data erased |
| `PUT /learning-state` | `{ state }` | `{ state }`: merged result (see ARCHITECTURE § Sync) |

## AI: signed in, password current, per-IP and per-user quota

| Method and path | Body | Response |
|---|---|---|
| `POST /v1/tutor` | `{ question ≤2000, topicTitle?, strand?, simulation?, simulationState?, mastery?, mode?: "tutor" or "explain_trial" }` | `{ answer }` |
| `POST /v1/quiz` | `{ topicTitle, subtopics?: string[≤10], count? }` | `{ questions: [{ type, prompt, options, answerIndex, explanation }] }` |
| `POST /v1/identify` | `{ imageDataUrl }` (≤ about 1.5 MB image) | specimen object |
| `POST /v1/translate` | `{ text ≤2000, language: tw, fat, ee, gaa, dag, gur or kus }` | `{ text }` |

## Admin: `/v1/admin` (staff; each route names its permission)

| Method and path | Permission | Notes |
|---|---|---|
| `GET /permissions` | any staff | `{ groups: [{ id, label, permissions: [{ id, label }] }] }` |
| `GET /roles` | any staff | `{ roles: Role[], assignable: roleId[] }` (roles the caller may give) |
| `GET /roles/:id` | any staff | `{ role }` |
| `POST /roles` | `roles.manage` | `{ name, description?, permissions[] }` → 201 `{ role }`. Only permissions the caller holds |
| `PATCH /roles/:id` | `roles.manage` | Not built-in roles, not your own role, not roles above you |
| `DELETE /roles/:id` | `roles.manage` | 409 `role_in_use` if assigned |
| `GET /stats` | `dashboard.view` | `{ users: { total, admins, staff, learners, disabled, active7d }, aiRequestsToday, aiDailyLimitPerUser }` |
| `GET /users?search=&role=&status=&page=&limit=` | `users.view` | `role` may be a role id or `staff` |
| `POST /users` | `users.create` (+ `users.assign_roles` for non-learner roles) | `{ username, displayName?, role? }` → 201 `{ user, temporaryPassword }` |
| `POST /users/bulk` | `users.create` | `{ users: [{ username, displayName? }] }` (≤200, learners, all-or-nothing) |
| `GET /users/:id` | `users.view` | `{ user, progress, activeSessions, aiRequestsToday }` |
| `PATCH /users/:id` | `users.edit` for `displayName`/`status`; `users.assign_roles` for `role` | Role change signs the user out |
| `POST /users/:id/reset-password` | `users.passwords` | `{ temporaryPassword }` |
| `POST /users/:id/unlock` | `users.passwords` | 204 |
| `DELETE /users/:id` | `users.delete` | 204 |
| `GET /audit?page=&action=` | `audit.view` | `{ entries, total, page, pageSize }` |
| `GET /settings`, `PATCH /settings` | `settings.manage` | `{ registrationOpen, aiDailyLimitPerUser, auditRetentionDays }` |
| `GET /integrations` | `integrations.manage` | `{ encryptionAvailable, integrations: Integration[] }` |
| `PATCH /integrations/:provider` | `integrations.manage` | `{ apiKey?, enabled?, model? }` (model: OpenAI only) → `{ integration }` |
| `DELETE /integrations/:provider/key` | `integrations.manage` | Removes the dashboard key (falls back to env) |
| `POST /integrations/:provider/test` | `integrations.manage` | `{ apiKey? }` → `{ result: { ok, code, message } }` |

All user-targeted actions also require that the target's permissions are within the caller's (`canManage`). Only super administrators manage super administrators.

`provider` is one of `openai`, `khaya`, `youtube`. An `Integration` is:

```json
{
  "provider": "openai", "label": "OpenAI", "powers": "…", "envVar": "OPENAI_API_KEY", "getKeyUrl": "https://…",
  "enabled": true, "configured": true, "keySource": "dashboard",
  "dashboardKey": { "last4": "abcd", "updatedAt": "…", "updatedBy": "head.teacher" },
  "environmentKey": false, "decryptError": false,
  "options": { "model": "gpt-6-luna", "defaultModel": "gpt-6-luna" }
}
```

The key itself is never returned. Test `code` values: `ok`, `not_configured`, `disabled`, `invalid_key`, `out_of_credit`, `model_unavailable`, `api_not_enabled`, `rate_limited`, `forbidden`, `unreachable`, `unexpected`.
