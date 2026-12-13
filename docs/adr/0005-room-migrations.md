# ADR-0005: Real Room migrations; remove destructive migration

Status: Superseded by ADR-0006 · Date: 2026-12-13

## Context
`fallbackToDestructiveMigration()` with `exportSchema = false` deletes all learner progress on any schema change.

## Options considered
1. Keep destructive fallback (data loss on update).
2. Export schemas and write explicit/auto migrations with migration tests.

## Decision
Option 2, starting from the current v3 schema as the baseline (prototype had no released users [assumption]).

## Trade-offs
Every schema change needs a migration and a test.

## Consequences
`app/schemas/` committed; `room.schemaLocation` configured; `MigrationTestHelper` tests added when instrumented tests can run.
