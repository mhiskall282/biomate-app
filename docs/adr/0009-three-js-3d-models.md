# ADR-0009: Interactive 3D with three.js

Status: Accepted (owner request, 2026-12-13) · Date: 2026-12-13

## Context
The owner asked for most of the learning experience to be 3D. The learners use low-end Android phones, often offline.

## Decision
- **Library.** three.js, with models built **procedurally in code**: cells, DNA, organelles, the enzyme. There are no downloaded model files, so nothing extra is needed offline and there are no asset licences to track.
- **Where 3D appears:**
  - a 3D Models gallery (animal cell, plant cell, DNA double helix, chloroplast, mitochondrion, bacteriophage virus, neuron) with tappable labelled parts
  - a 3D DNA hero on Home
  - a 3D enzyme and substrate in the Enzyme lab that reacts to temperature and pH
  - a 3D model link on related topics
- **Loading.** three.js is lazy-loaded in its own chunk, so the first page load is unaffected. The service worker precaches the chunk, so 3D works offline.
- **Low-end and accessibility safeguards:**
  - device pixel ratio capped at 2
  - rendering pauses when off-screen or when the tab is hidden
  - auto-rotation off under `prefers-reduced-motion`
  - every model has a text description and a list of its parts, for screen readers and devices without WebGL
  - when WebGL is unavailable, a fallback message is shown instead of an error
- **Cleanup.** Geometries, materials and the renderer are disposed when a view unmounts.

## Consequences
The bundle grows by about 150 KB gzip, lazy-loaded. The procedural models are simplified teaching models, not anatomical scans; the UI says so.
