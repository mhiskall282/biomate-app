---
name: frontend-development
description: Use when building or changing BioMate PWA UI in web/ — pages, components, styles, client state, labs embedding.
---
# Frontend development

1. Read the target page plus `web/src/components/ui.tsx`, `web/src/hooks.ts`, `web/src/api/client.ts`.
2. Build with existing primitives: `PageHeader`, `Spinner`, `ErrorBox`, `EmptyState`, `AiPanel`, `useOnline`, `useStoreData`, `friendlyMessage`.
3. States: loading, error (with retry), empty, offline-disabled, success. No fake success.
4. A11y: one h1, labels, fieldset/legend, `aria-live`, focus-visible, ≥44 px targets. Styles via CSS variables in `web/src/styles.css`; test `data-text-size=xlarge` and `data-contrast=high`.
5. Hooks: no sync setState in effects, no impure render, stable loaders, cancelled guards.
6. Route? add in `web/src/App.tsx`; nav? `Layout` in `ui.tsx`.
7. Tests + checks: `npm run typecheck && npm run lint && npm test && npm run build && PW_CHANNEL=msedge npx playwright test` (in `web/`). Add a journey in `web/e2e/`.
8. Look at it at mobile width before done (see browser-testing skill).
