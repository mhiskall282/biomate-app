---
name: documentation
description: Use when BioMate behaviour, architecture, decisions, test results or operations change — keeps docs/, README and ADRs accurate.
---
# Documentation

Follow `.claude/rules/documentation.md`. After a change, update what applies:
- [ ] `docs/ARCHITECTURE.md` (Mermaid) — structure/data flow changed.
- [ ] `docs/adr/NNNN-*.md` + `docs/adr/README.md` — decision made or superseded.
- [ ] `docs/features/<slug>.md` — feature spec and acceptance criteria.
- [ ] `docs/TEST_RESULTS.md` — dated real results; unobserved = "not verified".
- [ ] `docs/WORKING_STATE.md` — works / partial / known issues / next.
- [ ] `docs/RISK_REGISTER.md` — new or retired risks.
- [ ] `docs/runbooks/` — deploy, rollback, key rotation steps affected.
- [ ] `README.md` quick start; `backend/.env.example` for new config (placeholders only).
No secrets or internal or employer details (public repo). Exact paths and commands; tables over prose.
