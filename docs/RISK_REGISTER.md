# BioMate — Risk Register

Updated: 2026-12-13. Likelihood/Impact: H / M / L. Owner: **PO** = product owner (John Okyere), **ENG** = engineering (Claude Code under PO direction).

| ID | Category | Risk | L | I | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|---|
| R-01 | Security | Real OpenAI key in `backend/.env.txt` is misused (it sat in plain text in a copied folder) | M | H | Excluded from git (done). **Revoke and rotate the key in the OpenAI dashboard.** Keep secrets only in host env vars. | PO | Open — action required |
| R-02 | Security | Provider keys extracted from a distributed APK | H | H | Remove keys from the app; all provider calls via backend (ADR-0002) | ENG | Mitigated: PWA has no keys; backend-only |
| R-03 | Security / cost | Backend used as a free OpenAI relay (public default token, client-chosen model, no rate limit) | H | H | Server-built requests, fixed model, token caps, rate limiting, required secret config (ADR-0003); OpenAI project budget limit | ENG + PO (budget) | Mitigated in code; budget cap pending (D8) |
| R-04 | Authentication | Shared app token in the APK is extractable — it is not user authentication | H | M | PWA uses no app token (it would be public). Rate limits + daily cap + budget | ENG | Closed: superseded by ADR-0006 |
| R-05 | Authorization | Anyone can post assignments / read any class code on the backend classroom routes | H | M | Classroom deferred; no classroom routes exist in the new backend | PO decision | Closed (deferred) |
| R-06 | Privacy | Data about minors stored server-side (classroom) or in cloud backups | M | H | No learner data on the server; all in browser IndexedDB | ENG | Mitigated |
| R-07 | Data integrity | Schema change wipes all learner progress (destructive migration) | H | M | IndexedDB versioned upgrade blocks; never drop stores | ENG | Mitigated (v1; rule in .claude/rules/database.md) |
| R-08 | Race condition | Lost XP/mastery updates from concurrent read-modify-write; duplicate offline-queue replays | M | M | Multi-store writes in one IndexedDB transaction; concurrency test | ENG | Mitigated |
| R-09 | API failure | OpenAI/Khaya/YouTube outages or quota exhaustion surface as raw errors | M | M | Stable error codes, 20 s timeout + 1 retry, friendly messages, retry buttons | ENG | Mitigated |
| R-10 | Third-party | Chart.js loaded unpinned from CDN (offline break, supply-chain) | H | M | Chart.js 4.6.3 vendored with license | ENG | Closed |
| R-11 | Third-party | Khaya endpoint/version uncertain (`/translate` vs `/v1/translate`) and language codes possibly wrong | M | M | PO confirms account API; contract test against provider docs | PO + ENG | Open |
| R-12 | Build | No Android SDK on the dev machine (build fails: "SDK location not found"); AGP 8.5 + Gradle 9.1 pairing unverified for compile on the dev machine; no CI | H | H | Not applicable to the PWA; Android build frozen in legacy/ | — | Closed (ADR-0006) |
| R-13 | Verification | Android runtime behaviour cannot be observed on this machine (no emulator: VT-x disabled) | H | H | Playwright mobile emulation in Edge; real-phone check before launch | PO | Reduced: real-phone check pending |
| R-14 | Content / safety | AI tutor for minors gives inaccurate or inappropriate answers | M | H | Strict system prompt, moderation on tutor input, "AI can be wrong" note; report path + RAG post-MVP | PO + ENG | Partly mitigated |
| R-15 | UX | Buttons that do nothing / unreachable features erode trust | H | M | Every control exercised by Playwright; no placeholders | ENG | Mitigated |
| R-16 | Deployment | Free-tier backend host sleeps → first AI request slow/time-out | M | L | Health warm-up, client timeout messaging, document host limits | ENG | Open |
| R-17 | Scalability | In-memory backend state; unbounded local tables | M | L | Only rate-limit counters in memory; specimens capped at 50 | ENG | Accepted (single instance) |
| R-18 | Repo hygiene | Public repo receives local files (SDK paths, IDE config, build outputs) | M | M | Hardened `.gitignore`, blocking pre-commit secret scan, CI secret scan | ENG | Mitigated |
