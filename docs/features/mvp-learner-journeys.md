# Feature spec — MVP learner journeys (PWA)

**Goal:** a Ghanaian SHS learner on a basic Android phone can study the biology syllabus, run experiments and get AI help, with core features working offline and no account.

| # | User story | Acceptance criteria | Test |
|---|---|---|---|
| 1 | First launch | Welcome explains privacy; "Start learning" persists across reloads | `app.spec` welcome |
| 2 | Study a topic | Search 24 topics; topic shows summary, indicator, notes, subtopics, mastery, lab link | `learning.spec`, `app.spec` |
| 3 | Quiz | AI-generated 5 questions; submit only when all answered; score, mastery, XP, review date stored atomically; wrong answers explained | `learning.spec` |
| 4 | Labs | 7 labs; every control works; no script errors; offline after first visit | `labs.spec`, `offline.spec` |
| 5 | Lab report | Save trial (honest saving/saved/error), list, AI explain, delete with confirm, print/PDF | `labs.spec` |
| 6 | Tutor | Ask; answer with read-aloud; 503/offline give clear message and retry | `tools.spec` |
| 7 | Translate | 6 Ghanaian languages via backend | `tools.spec` |
| 8 | Identify | Photo downscaled to ≤1024 px JPEG; result + history (max 50) | `tools.spec` |
| 9 | Settings | Text size, high contrast persist; feature status; delete all data | `tools.spec` |

**Data:** IndexedDB stores per `ARCHITECTURE.md` §5. **API:** `/v1/*` per §4. **Out of scope:** accounts, classroom, sync.
