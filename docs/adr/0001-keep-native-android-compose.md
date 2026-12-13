# ADR-0001: Keep the native Android (Kotlin/Compose) client

Status: Superseded by ADR-0006 · Date: 2026-12-13

## Context
The prototype is ~8.1k lines of Kotlin/Compose plus ~4.8k lines of HTML labs. Layering (UI → ViewModel → Repository → Room/Retrofit) is sound. Problems found are configuration, security, reachability and testing — not the framework.

## Problem
Rewrite (Flutter/React Native/web) or keep and harden?

## Options considered
1. Keep native Compose and fix defects.
2. Rewrite cross-platform to also cover iOS.
3. Rewrite as a PWA.

## Decision
Option 1.

## Rationale
Most features are implemented; a rewrite discards working code and adds months with no evidence that iOS is needed for the MVP. Target users are on Android in Ghana [assumption to confirm].

## Trade-offs
No iOS for MVP; the loose Swift files stay out of scope.

## Consequences
iOS folder is removed from the MVP repo (kept in git history). Compose skills apply.
