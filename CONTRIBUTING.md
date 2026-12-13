# Contributing to BioMate

Thank you for helping Ghanaian learners study biology. This guide covers how to propose a change and what we check before merging. The technical walk-through is in [docs/developers/maintainers-guide.md](docs/developers/maintainers-guide.md).

## Ways to help

- **Report a bug:** open an issue with steps to reproduce, what you expected, what happened, and your browser and phone model. Never paste passwords, API keys or learners' personal data.
- **Improve content:** curriculum notes (`web/src/data/`), glossary entries, lab explanations. Say which syllabus point it supports.
- **Translations and accessibility:** testing with TalkBack or VoiceOver is especially welcome.
- **Code:** pick an issue, or open one first for anything larger than a small fix, so we can agree the approach.
- **Security issues:** don't open a public issue. See [SECURITY.md](SECURITY.md).

## Development workflow

1. Fork, and branch from `main`: `feat/<short-name>` or `fix/<short-name>`.
2. Set up and run the checks:

   ```bash
   git config core.hooksPath .githooks          # blocking secret scan before each commit
   cd backend && npm ci && npm test
   cd ../web && npm ci && npm run typecheck && npm run lint && npm test && npm run build
   npx playwright install && npx playwright test # for UI changes
   ```
3. Write a test for every behaviour change, at the lowest layer that shows it (unit, then API, then Playwright). A bug fix starts with a failing test.
4. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `feat(web): …`, `fix(backend): …`, `docs: …`, `test: …`. One concern per commit; the body explains *why*.
5. Open a pull request describing what changed, why, how you tested it (including on a phone, if UI), and any screenshots.

## What reviewers check (the Definition of Done)

- CI is green: secret scan, backend tests on PGlite and PostgreSQL, web typecheck, lint, unit tests and build, Playwright, and `npm audit`.
- The architecture rules hold ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [`.claude/rules/`](.claude/rules/)):
  - the browser never calls AI providers
  - secrets live only on the server
  - routes → services → repositories
  - every admin route has a permission
  - no fake success messages
- Accessibility: labelled inputs, keyboard use, no new serious or critical axe violations, and the mobile layout fits 360 px.
- Privacy: no new personal data without updating [docs/PRIVACY.md](docs/PRIVACY.md), the export and deletion; no analytics or third-party scripts.
- Docs updated in the same pull request: user guides for visible changes, the API reference for endpoints, an ADR for decisions.
- Results are reported truthfully. Don't claim checks you didn't run.

The full list is in [docs/DEFINITION_OF_DONE.md](docs/DEFINITION_OF_DONE.md).

## Never commit

`.env` files (except `.env.example`), API keys, passwords, real learner data, `node_modules`, `dist` or test output. The pre-commit hook and CI block known secret patterns; don't bypass them with `--no-verify`. If you commit a secret by accident, tell a maintainer at once: the secret must be rotated, because removing it from history isn't enough.

## Code of conduct

Be respectful and constructive. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Licence

The project owner has not yet chosen an open-source licence. Until a `LICENSE` file is added, contributions are accepted on the understanding that they may be released under the licence the owner chooses.
