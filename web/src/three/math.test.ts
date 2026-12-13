import { describe, expect, it } from 'vitest';
import { MODEL_PARTS, partsFor } from '../data/modelParts';
import { MODELS, findModel, modelsForTopic } from '../data/models';
import { TOPICS } from '../data/curriculum';
import {
  capPixelRatio,
  complement,
  enzymeDistortion,
  helixPoints,
  isTap,
  molecularSpeed,
  seededRandom,
  substrateCount,
} from './math';

describe('3D helpers', () => {
  it('caps the pixel ratio and handles bad input', () => {
    expect(capPixelRatio(3)).toBe(2);
    expect(capPixelRatio(1.5)).toBe(1.5);
    expect(capPixelRatio(undefined)).toBe(1);
    expect(capPixelRatio(Number.NaN)).toBe(1);
  });

  it('distinguishes taps from drags', () => {
    expect(isTap({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(true);
    expect(isTap({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(false);
  });

  it('seeded random is deterministic and in [0,1)', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    const xs = Array.from({ length: 50 }, () => a());
    expect(xs).toEqual(Array.from({ length: 50 }, () => b()));
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('helix strands are opposite each other and span the height', () => {
    const s1 = helixPoints(10, { radius: 1, height: 6, phase: 0 });
    const s2 = helixPoints(10, { radius: 1, height: 6, phase: Math.PI });
    expect(s1).toHaveLength(10);
    expect(s1[0]![1]).toBeCloseTo(-3);
    expect(s1[9]![1]).toBeCloseTo(3);
    expect(s1[0]![0]).toBeCloseTo(-s2[0]![0]);
    expect(Math.hypot(s1[3]![0], s1[3]![2])).toBeCloseTo(1);
  });

  it('pairs bases A–T and G–C', () => {
    expect(complement('A')).toBe('T');
    expect(complement('C')).toBe('G');
  });

  it('enzyme distortion is 0 at optimum, grows away from it, and is 1 when denatured', () => {
    expect(enzymeDistortion(37, 7, false)).toBe(0);
    expect(enzymeDistortion(50, 9, false)).toBeGreaterThan(enzymeDistortion(40, 7.5, false));
    expect(enzymeDistortion(50, 9, false)).toBeLessThanOrEqual(0.6);
    expect(enzymeDistortion(60, 7, true)).toBe(1);
  });

  it('molecules move faster when warmer and substrate count scales with concentration', () => {
    expect(molecularSpeed(60)).toBeGreaterThan(molecularSpeed(10));
    expect(substrateCount(0)).toBe(0);
    expect(substrateCount(50)).toBe(5);
    expect(substrateCount(500)).toBe(10);
  });
});

describe('3D model catalogue', () => {
  it('has 7 models with unique ids, unique part ids and valid colours', () => {
    expect(MODELS).toHaveLength(7);
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(7);
    for (const m of MODELS) {
      const parts = partsFor(m.id);
      expect(parts.length).toBe(m.partCount);
      expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
      for (const p of parts) expect(p.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(Object.keys(MODEL_PARTS).sort()).toEqual(MODELS.map((m) => m.id).sort());
  });

  it('only references real curriculum topics', () => {
    const ids = new Set(TOPICS.map((t) => t.id));
    for (const m of MODELS) for (const t of m.topicIds) expect(ids.has(t)).toBe(true);
  });

  it('finds models by id and topic', () => {
    expect(findModel('dna')?.title).toBe('DNA double helix');
    expect(findModel('nope')).toBeUndefined();
    expect(modelsForTopic('photosynthesis').map((m) => m.id)).toEqual(['plant-cell', 'chloroplast']);
  });
});
