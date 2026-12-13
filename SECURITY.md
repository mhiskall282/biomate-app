# Security policy

BioMate is used by school learners, many of them minors. We take reports seriously.

## Reporting a vulnerability

- **Don't open a public issue** for a security problem.
- Use GitHub's private vulnerability reporting: the repository's **Security** tab → **Report a vulnerability**.
- Include what is affected, steps to reproduce, the impact you expect, and any proof of concept. Use test accounts on your own installation only. Never access other people's data or real schools' servers.

We aim to acknowledge reports within 5 working days and to agree a fix and disclosure timeline with you.

## Supported versions

Only the latest release on `main` receives security fixes.

## What's in scope

- Authentication, sessions, CSRF, and role and permission checks (privilege escalation between roles)
- Exposure of API keys, passwords, session tokens or learner data
- Injection (SQL, prompt injection that leaks data or bypasses moderation), XSS, CSP bypasses
- Lab simulation `postMessage` bridge abuse

Out of scope: denial of service by volume, social engineering, vulnerabilities in a deployment's own infrastructure (reverse proxy, host), and missing hardening that has no demonstrated impact.

## How BioMate protects data

The design is summarised in [docs/ARCHITECTURE.md §4](docs/ARCHITECTURE.md#4-security-design) and [docs/PRIVACY.md](docs/PRIVACY.md):
- scrypt password hashing and breached-password checks
- hashed session tokens in HttpOnly cookies
- granular, escalation-safe roles
- provider API keys encrypted at rest with AES-256-GCM and never returned by the API
- a strict Content Security Policy
- an audit log of every administrative action

## For operators

- Run behind HTTPS with `NODE_ENV=production`.
- Set `SETTINGS_ENCRYPTION_KEY` and back it up separately from the database.
- Keep two super administrators, give everyone else the least privilege they need, and review the audit log.
- Rotate API keys every 90 days and whenever staff with access leave ([runbooks/key-rotation.md](docs/runbooks/key-rotation.md)).
