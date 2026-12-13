# ADR-0011: Provider API keys managed from the admin dashboard

**Status:** Accepted (2026-12-13). Refines ADR-0002 (backend-only provider access); keys still never reach the browser.

## Context

Until v1.1, OpenAI, Khaya and YouTube keys came only from environment variables, so changing a key meant server access and a restart. The owner asked that administrators add and test all AI keys from the admin dashboard, so a school can switch features on without a developer.

## Decision

- New `integrations` table (migration 002), one row per provider:
  - the key encrypted with **AES-256-GCM** (random 96-bit IV, the provider name bound as additional authenticated data, versioned format `v1:iv:tag:ciphertext`)
  - the last 4 characters for recognition
  - `enabled`, `options` (OpenAI model) and `updated_by`
- The encryption key comes from `SETTINGS_ENCRYPTION_KEY` (32 bytes). It is required in production and with `DATABASE_URL`; without it the dashboard can't store keys (503 `encryption_not_configured`), but environment keys still work. For the embedded database in development, a key file `DATA_DIR/settings-encryption.key` (mode 600) is created automatically; for in-memory databases, an ephemeral key is used.
- **Precedence:** a dashboard key overrides the environment key. Removing it falls back to the environment. `enabled = false` turns the feature off regardless of key.
- **The API never returns a key.** The audit log records saves, removals and tests, without key material.
- **Hot reload:** routes hold stable provider handles (Proxies) whose implementation `integrations.reload()` swaps after each change, with no restart. Other processes reload every 60 s.
- **Test connection** makes one minimal real call per provider and maps results to plain codes:
  - OpenAI: a tiny chat completion (the only reliable check for credit)
  - Khaya: translate "Hello"
  - YouTube: `i18nLanguages.list`, 1 quota unit
- Access is the `integrations.manage` permission (ADR-0010). The Administrator starter role deliberately lacks it.

## Consequences

- Schools manage their own keys without shell access; rotation is paste, test, save.
- A database dump alone does not reveal keys. Losing `SETTINGS_ENCRYPTION_KEY` loses only the stored keys (re-enter them), so it must be backed up separately.
- Anyone with `integrations.manage` can replace keys (and so redirect spend). Keep that permission scarce, and use provider budgets.
- The encryption key isn't rotated automatically. Rotating it means re-entering keys (documented in the runbook).
