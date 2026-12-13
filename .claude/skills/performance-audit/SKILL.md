---
name: performance-audit
description: Use to check BioMate performance on low-end phones and slow networks — bundle size, precache size, load and interaction cost, data usage.
---
# Performance audit

1. `cd web && npm run build` → record JS/CSS sizes and Workbox `precache N entries (X KiB)`. Baseline: JS ≈ 330 KB raw / 104 KB gzip; precache 21 entries ≈ 685 KiB. Flag growth > 10%.
2. Find heavy imports (`npx vite-bundle-visualizer` if needed — dev only, don't commit output). Lazy-load rarely used pages with `React.lazy` if the entry chunk grows.
3. Lab assets in `web/public/sims/`: avoid large inline images; vendored libs pinned and minified.
4. Runtime: Playwright with CPU throttling (CDP `Emulation.setCPUThrottlingRate` 4–6x) and `Network.emulateNetworkConditions` (slow 3G) on Pixel 7 project; measure time to Home visible and lab interactive.
5. Data use: AI calls only on learner action; images downscaled to ≤1024 px JPEG before upload (`web/src/pages/Tools.tsx`); videos only when online.
6. Report numbers measured, not estimated; propose fixes with expected gain labelled "expected".
