---
name: debugging
description: Use for any BioMate bug, failing test or unexpected behaviour — evidence-based diagnosis before changing code.
---
# Debugging

1. Reproduce with the smallest command (single vitest/node:test/Playwright test with `--project` and `-g`).
2. Collect evidence: exact error, Playwright trace (`--trace on`), `page.on('console'|'requestfailed'|'pageerror')` logging, backend JSON logs (request id).
3. Form hypotheses; test each; write down which were ruled out.
4. Known traps in this repo:
   - 500 on SPA routes → `WEB_DIST_DIR` must resolve absolute (`res.sendFile`).
   - Offline page shows a bare lab → route/static prefix collision with Workbox clean URLs.
   - First visit not offline-capable → service worker needs `clientsClaim`.
   - Workbox cache keys carry `__WB_REVISION__` → use `caches.match(url, { ignoreSearch: true })`.
   - Inline handlers blocked in labs → `/sims/*` CSP needs `script-src-attr 'unsafe-inline'`.
   - vitest ESM errors with jsdom on Node 22.11 → tests run in `node` env.
   - eslint `set-state-in-effect` / `purity` → restructure, don't disable.
5. Fix root cause; add a regression test; rerun the full relevant gate.
6. Remove temporary debug specs/logging before committing.
