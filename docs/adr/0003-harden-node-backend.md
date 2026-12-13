# ADR-0003: Harden the existing Node/Express backend rather than rewriting it

Status: Proposed — **owner decision requested** (Node vs Spring Boot) · Date: 2026-12-13

## Context
`backend-example/server.js` is 55 lines of Express with 3 dependencies and 0 audit findings, but no validation, rate limiting, tests or lockfile. The owner's primary stack is Java 21 / Spring Boot.

## Problem
Which backend stack for the MVP?

## Options considered
1. Harden Node/Express (helmet, express-rate-limit, validation, node:test + supertest, lockfile).
2. Rewrite in Spring Boot 3 / Java 21.

## Decision (proposed)
Option 1 for the MVP.

## Rationale
The backend is a stateless request-builder; Node does this with a small footprint and fast cold start on free hosts. Rewriting adds effort without changing behaviour.

## Trade-offs
Two languages in the repo. If the backend later gains accounts, persistence and classroom logic, Spring Boot (owner's strength) becomes the better long-term home — revisit then.

## Consequences
Folder renamed `backend-example/` → `backend/`; lockfile committed; CI runs `npm ci && npm test && npm audit`.
