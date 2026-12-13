# Coding standards

## TypeScript (web)
- `strict` + `noUncheckedIndexedAccess`; no `any`, no non-null `!` unless the invariant is local and obvious. Narrow `unknown` errors (`err instanceof ApiFailure`).
- Function components and hooks only. Effects must not call `setState` synchronously (eslint `react-hooks/set-state-in-effect`); derive state or set it in event handlers/async callbacks with a `cancelled` guard.
- No impure calls during render (`Date.now()`, `Math.random()`): capture once with `useState(() => …)`.
- `useStoreData(load, initial)` requires a stable `load` (module-level function or `useCallback`).
- Pure domain logic goes in `src/logic/` with unit tests. Clamp and validate numeric input (see `updateProgress`).
- Do not disable lint rules to pass CI; fix the cause.
- `console.warn`/`console.error` only, never log learner content.

## JavaScript (backend)
- ESM, Node ≥ 20, no transpiler. Small modules; dependency injection via `createApp({config, providers, log})` so tests stub providers.
- Throw `ApiError` helpers (`badRequest`, `notConfigured`, `upstreamUnavailable`); the error middleware maps them. Never leak stack traces or provider messages to clients.
- Logs are JSON lines with request id; never log request bodies, prompts, images or keys.

## General
- Names say what things are; comments explain *why*.
- Keep diffs focused; no drive-by reformatting.
- LF line endings (`.gitattributes` enforces).
