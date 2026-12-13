# ADR-0004: No user accounts in the MVP; honest persisted role choice

Status: Accepted (owner approval 2026-12-13) · Date: 2026-12-13

## Context
Current "Learner Login / Facilitator Login" sets an in-memory flag with no credentials. The only feature that needs identity is the live classroom, whose backend is in-memory and unauthenticated.

## Options considered
1. Keep fake login (misleading).
2. Real accounts now (OIDC provider + server DB + authorization + privacy review for minors).
3. No accounts; persisted role preference; defer classroom.

## Decision (proposed)
Option 3.

## Rationale
The learner value proposition works fully on-device. Real accounts for minors bring privacy obligations that should be designed deliberately, not rushed.

## Trade-offs
No cross-device progress; no teacher live view in MVP.

## Consequences
`AuthScreen` becomes a role chooser stored in DataStore/SharedPreferences; Settings persist; classroom routes removed from the backend and hidden in the app until a later milestone.

## Note (2026-12-13, ADR-0006)
The PWA has no classroom, so there is no role to choose. The persisted role chooser is replaced by a first-launch welcome screen (`onboarded` in `biomate.settings.v1`). The decision itself (no accounts) is unchanged.
