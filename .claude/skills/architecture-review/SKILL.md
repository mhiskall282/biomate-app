---
name: architecture-review
description: Use when a change adds a dependency, storage, endpoint, route, service-worker behaviour or lab bridge method, or when reviewing BioMate's overall design.
---
# Architecture review

Check each invariant (CLAUDE.md, `.claude/rules/architecture.md`):
- [ ] Provider calls only in `backend/src/providers/`; browser talks only to same-origin `/v1/*`, `/health`.
- [ ] `web/src/logic/` stays pure; `api/client.ts` sole fetcher; `data/store.ts` sole IndexedDB user.
- [ ] New lab messages handled in both `web/public/sims/bridge.js` and `web/src/pages/Labs.tsx` with origin + source checks.
- [ ] No SPA route shares a prefix with a static dir; new non-SPA paths added to `navigateFallbackDenylist`.
- [ ] New static assets matched by `workbox.globPatterns`; offline story stated.
- [ ] CSP unchanged or tightened; no new cross-origin sources.
- [ ] Dependency justified (size: `npm run build` output), license OK, `npm audit --omit=dev` = 0.
- [ ] Error contract `{error:{code,message}}` preserved.
Record decisions as `docs/adr/NNNN-*.md`, update `docs/adr/README.md` and `docs/ARCHITECTURE.md`.
