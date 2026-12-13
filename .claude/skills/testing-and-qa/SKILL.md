---
name: testing-and-qa
description: Use to add tests, reproduce a BioMate bug, or verify a change end-to-end before commit; also to record results in docs/TEST_RESULTS.md.
---
# Testing and QA

Full gate (run what applies, record real output):
```bash
cd backend && npm test && npm audit --omit=dev
cd web && npm run typecheck && npm run lint && npm test && npm run build
cd web && PW_CHANNEL=msedge npx playwright test        # CI: chromium, no PW_CHANNEL
```
- Bug → failing test first at lowest layer: `web/src/logic/*.test.ts`, `web/src/data/store.test.ts`, `backend/test/api.test.js`, or `web/e2e/*.spec.ts`.
- E2E: `import { test, expect, stubAi, onboard, expectNoHorizontalOverflow } from './fixtures'`; assert visible outcome and recorded request body; run both `desktop` and `mobile` projects.
- One spec: `npx playwright test e2e/labs.spec.ts --project=mobile -g "Enzyme"`. Debug: `--trace on`, then `npx playwright show-trace test-results/**/trace.zip`.
- Failures: never relax assertions or widen `allowConsole`; find the cause (see debugging skill).
- Update `docs/TEST_RESULTS.md` with date, commands, counts, failures; unrun checks = "not verified".
