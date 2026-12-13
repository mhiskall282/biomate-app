# Documentation rules

- Docs live in `docs/`. Keep them true to the code; update in the same change that alters behaviour.
- `docs/ARCHITECTURE.md` — current system (Mermaid diagrams). `docs/adr/NNNN-title.md` — decisions (Context / Decision / Consequences / Status); index in `docs/adr/README.md`; never rewrite an accepted ADR, supersede it.
- `docs/TEST_RESULTS.md` — dated, real command outputs/counts. Label anything not observed as "expected"/"not verified".
- `docs/WORKING_STATE.md` — what works, what's partial, known issues, next steps.
- `docs/features/<feature>.md` — spec: goal, user story, acceptance criteria, API/data touched, tests.
- `docs/runbooks/` — deploy, rollback, key rotation; commands copy-pasteable, with how to verify and undo.
- `docs/legacy/` — prototype docs, historical only.
- README.md — what it is, quick start, links. No secrets, no internal or employer details (public repo).
- Write plainly; prefer tables and checklists; give exact paths and commands.
