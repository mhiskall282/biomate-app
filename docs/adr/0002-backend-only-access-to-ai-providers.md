# ADR-0002: The backend is the only path to paid providers; no keys in the APK

Status: Accepted (owner approval 2026-12-13) · Date: 2026-12-13

## Context
Keys for OpenAI, Khaya and YouTube are compiled into `BuildConfig` and release builds are not minified. The optional proxy mode is broken (missing auth header). The target repo is public.

## Problem
How does the app reach AI services without exposing secrets or the owner's budget?

## Options considered
1. Keys in the APK (status quo) — trivially extractable.
2. Keys in the APK but obfuscated — still extractable; security by obscurity.
3. Backend proxy that forwards client bodies — hides keys but is an open relay.
4. Backend with a narrow, task-specific API that builds provider requests itself.

## Decision
Option 4. Remove `OPENAI_API_KEY`, `KHAYA_API_KEY`, `YOUTUBE_API_KEY` from the app build entirely.

## Rationale
Only option where the client cannot choose model, token count or prompt structure; secrets never leave the server.

## Trade-offs
AI features need the backend online and deployed; adds one deployable.

## Consequences
New endpoints `/v1/tutor`, `/v1/quiz`, `/v1/identify`, `/v1/translate`, `/v1/videos`; Android uses one `BackendClient`. Prompt templates move server-side (or are sent as constrained context).
