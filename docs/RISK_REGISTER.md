# BioMate — Risk Register

Updated: 2026-12-13. Likelihood/Impact: H / M / L. Owner: **PO** = product owner (John Okyere), **ENG** = engineering (Claude Code under PO direction).

| ID | Category | Risk | L | I | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|---|
| R-01 | Security | Real OpenAI key in `backend-example/.env.txt` is misused (it sat in plain text in a copied folder) | M | H | Excluded from git (done). **Revoke and rotate the key in the OpenAI dashboard.** Keep secrets only in host env vars. | PO | Open — action required |
| R-02 | Security | Provider keys extracted from a distributed APK | H | H | Remove keys from the app; all provider calls via backend (ADR-0002) | ENG | Open |
| R-03 | Security / cost | Backend used as a free OpenAI relay (public default token, client-chosen model, no rate limit) | H | H | Server-built requests, fixed model, token caps, rate limiting, required secret config (ADR-0003); OpenAI project budget limit | ENG + PO (budget) | Open |
| R-04 | Authentication | Shared app token in the APK is extractable — it is not user authentication | H | M | Treat as abuse-friction only; rely on rate limits + spend caps for MVP; Play Integrity / accounts later | ENG | Accepted for MVP (pending PO) |
| R-05 | Authorization | Anyone can post assignments / read any class code on the backend classroom routes | H | M | Classroom deferred from MVP; routes disabled until real accounts exist | PO decision | Open |
| R-06 | Privacy | Data about minors stored server-side (classroom) or in cloud backups | M | H | No learner PII on the server in MVP; restrict Android auto-backup to settings only | ENG | Open |
| R-07 | Data integrity | Schema change wipes all learner progress (destructive migration) | H | M | Export schema, write migrations from v3, migration tests | ENG | Open |
| R-08 | Race condition | Lost XP/mastery updates from concurrent read-modify-write; duplicate offline-queue replays | M | M | Transactions / atomic SQL, single-flight queue flush, attempt cap | ENG | Open |
| R-09 | API failure | OpenAI/Khaya/YouTube outages or quota exhaustion surface as raw errors | M | M | Friendly error states, timeouts, cached responses, backend returns stable error codes | ENG | Open |
| R-10 | Third-party | Chart.js loaded unpinned from CDN (offline break, supply-chain) | H | M | Bundle a pinned copy in assets with its license | ENG | Open |
| R-11 | Third-party | Khaya endpoint/version uncertain (`/translate` vs `/v1/translate`) and language codes possibly wrong | M | M | PO confirms account API; contract test against provider docs | PO + ENG | Open |
| R-12 | Build | No Android SDK on the dev machine (build fails: "SDK location not found"); AGP 8.5 + Gradle 9.1 pairing unverified for compile on the dev machine; no CI | H | H | Pin supported versions; GitHub Actions build as the independent gate; SDK install (PO approval) | ENG + PO | Open |
| R-13 | Verification | Android runtime behaviour cannot be observed on this machine (no emulator: VT-x disabled) | H | H | Physical device over USB, or enable virtualization in BIOS; CI instrumented tests later | PO | Open |
| R-14 | Content / safety | AI tutor for minors gives inaccurate or inappropriate answers | M | H | Strict system prompt, moderation on backend, "report answer" path, curriculum source content (later RAG) | PO + ENG | Open |
| R-15 | UX | Buttons that do nothing / unreachable features erode trust | H | M | Route or delete; Playwright + device checklist | ENG | Open |
| R-16 | Deployment | Free-tier backend host sleeps → first AI request slow/time-out | M | L | Health warm-up, client timeout messaging, document host limits | ENG | Open |
| R-17 | Scalability | In-memory backend state; unbounded local tables | M | L | No in-memory state in MVP backend; prune local history | ENG | Open |
| R-18 | Repo hygiene | Public repo receives local files (SDK paths, IDE config, build outputs) | M | M | Hardened `.gitignore`, pre-push secret scan, CI secret scanning | ENG | Mitigated (baseline) |
