// Pure helpers for the 3D views. No three.js import, so they are unit-testable in node.

export type Vec3 = [number, number, number];

/** Caps the device pixel ratio to keep low-end phones responsive. */
export function capPixelRatio(dpr: number | undefined, max = 2): number {
  if (!dpr || !Number.isFinite(dpr) || dpr <= 0) return 1;
  return Math.min(dpr, max);
}

/** A pointer press counts as a tap (pick) only if it barely moved; otherwise it was an orbit drag. */
export function isTap(down: { x: number; y: number }, up: { x: number; y: number }, tolerancePx = 6): boolean {
  return Math.hypot(up.x - down.x, up.y - down.y) <= tolerancePx;
}

/** Deterministic PRNG (mulberry32) so procedural models look the same on every device and test run. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Points along one strand of a helix around the y axis. `phase` in radians (π gives the partner strand). */
export function helixPoints(count: number, { radius = 1, turns = 2, height = 6, phase = 0 } = {}): Vec3[] {
  const pts: Vec3[] = [];
  const n = Math.max(2, Math.floor(count));
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    const angle = phase + f * turns * Math.PI * 2;
    pts.push([Math.cos(angle) * radius, f * height - height / 2, Math.sin(angle) * radius]);
  }
  return pts;
}

/** Complementary base for a DNA base letter. */
export function complement(base: 'A' | 'T' | 'G' | 'C'): 'A' | 'T' | 'G' | 'C' {
  return ({ A: 'T', T: 'A', G: 'C', C: 'G' } as const)[base];
}

/**
 * How misshapen the enzyme's active site is (0 = perfect fit, 1 = fully denatured).
 * Mirrors logic/models.ts: denatured above 55 °C or outside pH 3–11; partial distortion
 * as pH moves away from 7 or temperature rises above 45 °C.
 */
export function enzymeDistortion(temperature: number, ph: number, denatured: boolean): number {
  if (denatured) return 1;
  const phPart = Math.abs(ph - 7) / 8;
  const heatPart = Math.max(0, temperature - 45) / 25;
  return Math.min(0.6, Math.max(0, phPart + heatPart));
}

/** Relative molecular speed from temperature (kinetic theory, simplified). */
export function molecularSpeed(temperature: number): number {
  return Math.max(0.15, Math.min(2.2, (temperature + 5) / 42));
}

/** Number of substrate molecules shown for a 0–100 concentration (0–max). */
export function substrateCount(concentration: number, max = 10): number {
  return Math.round((Math.max(0, Math.min(100, concentration)) / 100) * max);
}
