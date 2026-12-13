# Frontend rules

- **Mobile first:** design for ~360–412 px; no horizontal overflow (`expectNoHorizontalOverflow`). Tap targets ≥ 44 px (`.btn` min-height). Content must clear the fixed bottom nav.
- **Accessibility:** every page sets a single `<h1>` via `PageHeader` (also sets `document.title`). Inputs have labels; radio groups use `fieldset`/`legend`; status updates use `aria-live`; errors use `role="alert"` (`ErrorBox`); meters expose `role="meter"` with `aria-valuenow`. Keep the skip link and visible `:focus-visible`. Respect `prefers-reduced-motion`.
- **Text size & contrast:** sizes come from `rem`; `data-text-size` (`normal|large|xlarge`) and `data-contrast="high"` on `<html>` must keep layouts usable. Use CSS variables in `src/styles.css`, not hard-coded colours.
- **Offline:** anything not needing the network must work offline (topics, labs, glossary, progress, trials). Network features use `useOnline()` and are disabled with an explanation; the Layout banner states what still works.
- **Loading/error/empty:** every async view shows `Spinner`, `ErrorBox` (with retry where sensible) and `EmptyState`. Use `friendlyMessage(err)`; never show raw errors.
- **AI output:** plain text only, with the note that AI can be wrong. Read-aloud via `speak()` only when `speechSupported()`.
- **Labs:** iframe title `"<Lab title> simulation"`; changes in `web/public/sims/*.html` must keep working standalone and embedded, load nothing cross-origin, and report saves honestly (`onBioMateTrialSaved`).
- **PWA:** new static assets must match `workbox.globPatterns` in `vite.config.ts`; new non-SPA paths go in `navigateFallbackDenylist`. Icons: `public/icons/*`, `public/favicon.svg`.
- Print: anything not useful on paper gets `.no-print` (Trials page prints as a lab report).
