# Definition of Done

## Feature
- [ ] Spec in `docs/features/<name>.md` with acceptance criteria
- [ ] Implementation follows `docs/ARCHITECTURE.md`; no unrelated changes
- [ ] Input validation and error handling implemented (no raw exception text to users)
- [ ] Security implications reviewed (secrets, authz, data exposure)
- [ ] Unit tests pass; integration tests pass where applicable; new bug fixes have regression tests
- [ ] `./gradlew lintDebug` and Kotlin compile clean (no new warnings in touched files); backend `npm test` passes
- [ ] Browser (labs) / device (app) verification done, evidence recorded; no unexpected console errors
- [ ] Docs updated (README/feature spec/ADR as relevant), `WORKING_STATE.md` updated
- [ ] Independent code review of the diff completed
- [ ] Committed (conventional message), CI green, pushed

## Release
- [ ] All critical journeys in `TESTING_STRATEGY.md` §5 pass on a real device
- [ ] Signed release build succeeds with R8; APK/AAB contains no provider keys
- [ ] Critical automated suites pass in CI
- [ ] No open P0/P1 security findings (or explicitly accepted by the owner in writing)
- [ ] Environment configuration verified on the deployed backend; `/health` OK
- [ ] Room migrations reviewed and tested
- [ ] Deployment and rollback runbooks written and followed once
- [ ] Known limitations listed in release notes

BioMate is never declared "bug-free"; reports state what was verified and what remains uncertain.
