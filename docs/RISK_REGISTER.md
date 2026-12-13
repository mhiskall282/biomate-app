# BioMate — Risk Register

Updated: 2026-12-13 (v1.1: accounts, PostgreSQL, 3D). Likelihood/Impact: H / M / L. Owner: **PO** = product owner (John Okyere), **ENG** = engineering (Claude Code under PO direction).

| ID | Category | Risk | L | I | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|---|
| R-01 | Security | The OpenAI key from `backend/.env.txt` is misused | L | H | Owner confirmed it was never published; now only in git-ignored `backend/.env`; never committed; secret scan blocks commits. Rotate before public launch; production gets its own key with a budget | PO | Open: rotate before launch |
| R-02 | Security | Provider keys extracted from a distributed APK | H | H | Remove keys from the app; all provider calls via backend (ADR-0002) | ENG | Mitigated: PWA has no keys; backend-only |
| R-03 | Security / cost | Backend used as a free OpenAI relay (public default token, client-chosen model, no rate limit) | H | H | Server-built requests, fixed model, token caps, rate limiting, required secret config (ADR-0003); OpenAI project budget limit | ENG + PO (budget) | Mitigated in code; budget cap pending (D8) |
| R-04 | Authentication | Weak or stolen learner passwords; credential stuffing | M | M | ADR-0007: 15-char minimum, blocklist, HIBP check, scrypt, lockout after 5 failures, auth IP rate limit, generic errors, hashed session tokens, short admin sessions | ENG | Mitigated (tested) |
| R-05 | Authorization | A learner reaches admin functions or another learner's data | M | H | `requireRole('admin')` on all admin routes, per-user queries only (`/me`), service-level checks; tests for 401/403 paths | ENG | Mitigated (tested) |
| R-06 | Privacy | Personal data about minors now stored on the server (accounts, progress) | M | H | Data minimisation (no email/phone/DOB), consent + guardian flag, export and erasure in-app, audit anonymisation, retention purge, privacy notice, `docs/PRIVACY.md`; controller must collect guardian consent | PO + ENG | Mitigated in product; PO actions in PRIVACY.md checklist |
| R-07 | Data integrity | Schema change wipes all learner progress (destructive migration) | H | M | IndexedDB versioned upgrade blocks; never drop stores | ENG | Mitigated (v1; rule in .claude/rules/database.md) |
| R-08 | Race condition | Lost XP/mastery updates from concurrent read-modify-write; duplicate offline-queue replays | M | M | Multi-store writes in one IndexedDB transaction; concurrency test | ENG | Mitigated |
| R-09 | API failure | OpenAI/Khaya/YouTube outages or quota exhaustion surface as raw errors | M | M | Stable error codes, 20 s timeout + 1 retry, friendly messages, retry buttons | ENG | Mitigated |
| R-10 | Third-party | Chart.js loaded unpinned from CDN (offline break, supply-chain) | H | M | Chart.js 4.6.3 vendored with license | ENG | Closed |
| R-11 | Third-party | Khaya API changed (new host `api.khaya.ai`, Bearer auth) | M | M | Adapter rewritten to the official SDK's contract (verified against Khaya-AI/khaya-sdk source); 402 → `translation_out_of_credit`; still untested live (no key) | PO + ENG | Reduced: live check needs a key |
| R-12 | Build | No Android SDK on the dev machine (build fails: "SDK location not found"); AGP 8.5 + Gradle 9.1 pairing unverified for compile on the dev machine; no CI | H | H | Not applicable to the PWA; Android build frozen in legacy/ | — | Closed (ADR-0006) |
| R-13 | Verification | Android runtime behaviour cannot be observed on this machine (no emulator: VT-x disabled) | H | H | Playwright mobile emulation in Edge; real-phone check before launch | PO | Reduced: real-phone check pending |
| R-14 | Content / safety | AI tutor for minors gives inaccurate or inappropriate answers | M | H | Strict system prompt, moderation on tutor input, "AI can be wrong" note; report path + RAG post-MVP | PO + ENG | Partly mitigated |
| R-15 | UX | Buttons that do nothing / unreachable features erode trust | H | M | Every control exercised by Playwright; no placeholders | ENG | Mitigated |
| R-16 | Deployment | Free-tier backend host sleeps → first AI request slow/time-out | M | L | Health warm-up, client timeout messaging, document host limits | ENG | Open |
| R-17 | Scalability | Embedded PGlite allows one process; in-memory rate-limit counters | M | M | Use PostgreSQL (`DATABASE_URL`) for anything beyond one small school; AI daily caps are in the database; specimens capped at 50, trials 300 | ENG | Accepted with guidance (ADR-0008) |
| R-18 | Repo hygiene | Public repo receives local files (SDK paths, IDE config, build outputs) | M | M | Hardened `.gitignore`, blocking pre-commit secret scan, CI secret scan | ENG | Mitigated |
| R-19 | Availability | Every administrator locked out or removed | L | H | Services refuse to disable, demote or delete the last active admin or yourself; `create-admin` CLI recovers from the server | ENG | Mitigated (tested) |
| R-20 | Privacy | Shared classroom phones expose the previous learner's data | H | M | Sign-out syncs then wipes IndexedDB and the cached profile; sessions are HttpOnly cookies | ENG | Mitigated (tested) |
| R-21 | Cost / availability | OpenAI account out of credit or budget, so AI stops | H | M | Mapped to `ai_out_of_credit` with an honest message, quota refunded; per-learner and global daily caps; budget alerts in the dashboard | PO | Open: account has no credit today |
| R-22 | Third-party | `gpt-4o-mini` retires 2027-01-14 | H | M | Default model moved to `gpt-6-luna` (configurable `OPENAI_MODEL`); uses `max_completion_tokens` | ENG | Mitigated; verify answers once credit exists |
| R-23 | Data | Database loss or bad migration | L | H | Migrations transactional and append-only; backup and restore runbook; tested restore each term | PO (ops) | Open: needs a backup schedule at deploy |
| R-24 | Compatibility | Safari on plain-HTTP LAN servers broken by `upgrade-insecure-requests` | M | H | Directive sent only over HTTPS; regression test; WebKit e2e project | ENG | Closed (found by WebKit run) |
| R-25 | Accessibility | Automated checks miss screen-reader problems | M | M | axe scan in CI (0 serious/critical), labelled forms, live regions; manual TalkBack/VoiceOver check before launch | PO | Open |

