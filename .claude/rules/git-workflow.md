# Git workflow

- Branch: `main` is releasable. Larger work on `feat/<slug>` / `fix/<slug>`; open a PR when a remote exists.
- Commits: Conventional Commits with scope (`web`, `backend`, `docs`, `ci`, `sims`). One concern per commit; message body says *why*. Trailer:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- PR body ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- Before committing: stage explicit paths, review `git diff --cached`, run the blocking secret scan from CLAUDE.md, and run checks for what changed (backend `npm test`; web typecheck/lint/test/build, Playwright for UI changes).
- Never: force-push, rewrite pushed history, `git reset --hard`/`git clean -fd` on user work, commit `.env*` (except `.env.example`), `node_modules`, `dist`, `test-results`, or `backend/.env.txt`. Leave the untracked `New folder/` alone.
- Push only after validation passes; inspect the remote (`git ls-remote`) first. Remote: `https://github.com/mhiskall282/biomate-app` (public).
- If a pre-commit scan was skipped or a bad commit is local-only, amend/reset locally; if pushed, add a fixing commit and rotate any exposed secret.
