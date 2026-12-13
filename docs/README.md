# BioMate documentation

Start with the row that describes you.

| I am… | Start here | Then |
|---|---|---|
| **A learner, parent or guardian** | [Learner guide](guides/learners.md) | In the app: **More → Privacy** |
| **A school administrator or staff member** | [Administrator guide](guides/admin/README.md) | [Users and classes](guides/admin/users-and-classes.md) · [Roles and permissions](guides/admin/roles-and-permissions.md) · [Integrations (API keys)](guides/admin/integrations.md) · [Settings, audit and privacy](guides/admin/settings-audit-privacy.md) |
| **The person who runs the server** (IT, DevOps) | [Deploy](runbooks/deploy.md) | [Administration runbook](runbooks/administration.md) · [Backup and restore](runbooks/backup-restore.md) · [Rollback](runbooks/rollback.md) · [Key rotation](runbooks/key-rotation.md) · [Security policy](../SECURITY.md) |
| **A data protection lead** | [Privacy and data protection](PRIVACY.md) | [Settings, audit and privacy](guides/admin/settings-audit-privacy.md) |
| **An open-source contributor or maintainer** | [Contributing](../CONTRIBUTING.md) | [Maintainer's guide](developers/maintainers-guide.md) · [API reference](developers/api-reference.md) · [Architecture](ARCHITECTURE.md) · [Testing strategy](TESTING_STRATEGY.md) · [Definition of done](DEFINITION_OF_DONE.md) |
| **Evaluating the project** | [README](../README.md) | [Working state](WORKING_STATE.md) · [Test results](TEST_RESULTS.md) · [Risk register](RISK_REGISTER.md) · [Roadmap](MVP_ROADMAP.md) |

## Decisions and history

- [Architecture decision records](adr/README.md): why BioMate is built the way it is (PWA, backend-only AI, accounts, PostgreSQL, 3D, roles, dashboard-managed keys)
- [Feature specs](features/): goals and acceptance criteria
- Discovery audits of the original prototype: [product](PRODUCT_AUDIT.md), [engineering](ENGINEERING_AUDIT.md); [legacy docs](legacy/)

## Writing docs

Keep them true to the code and update them in the same change. Write plainly for the audience, with exact steps. Never include secrets or real personal data. See [`.claude/rules/documentation.md`](../.claude/rules/documentation.md).
