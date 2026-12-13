---
name: git-release-workflow
description: Use when committing, pushing, tagging or releasing BioMate — enforces atomic conventional commits, blocking secret scan, validation before push, no force-push.
---
# Git and release workflow

1. `git status --short`; stage explicit paths only (never touch `New folder/`).
2. `git diff --cached` review; run the blocking scan (CLAUDE.md). Any hit → unstage/fix; do not commit.
3. Checks for what changed pass (backend `npm test`; web typecheck/lint/test/build; Playwright for UI).
4. Commit: `type(scope): summary`, body with *why*, trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
5. Push: `git ls-remote origin` first; `git push origin <branch>` (never `--force`). Confirm CI green.
6. Release: update `docs/TEST_RESULTS.md`, `docs/WORKING_STATE.md`; tag `vX.Y.Z` (`git tag -a`), push the tag.
7. Deploy/rollback per `docs/runbooks/`. A leaked secret → rotate first, then fix history only if not yet pushed.
