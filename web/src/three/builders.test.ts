// Geometry construction is CPU-only, so the procedural builders can be checked in node (no WebGL).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { partsFor } from '../data/modelParts';
import { MODELS } from '../data/models';
import { buildModel, hasBuilder } from './builders';
import { buildEnzymeScene } from './enzyme';
import { partIdOf } from './engine';

function meshesOf(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o);
  });
  return meshes;
}

describe('procedural model builders', () => {
  for (const model of MODELS) {
    it(`${model.id}: builds every catalogued part, and every mesh is pickable`, () => {
      expect(hasBuilder(model.id)).toBe(true);
      const content = buildModel(model.id, partsFor(model.id));
      const meshes = meshesOf(content.root);
      expect(meshes.length).toBeGreaterThan(3);
      const built = new Set(meshes.map((m) => partIdOf(m)));
      expect(built.has(undefined)).toBe(false);
      for (const part of partsFor(model.id)) expect(built, `part ${part.id}`).toContain(part.id);
      // content fits the framing radius used for the camera
      const box = new THREE.Box3().setFromObject(content.root);
      const extent = box.getSize(new THREE.Vector3());
      const halfExtent = Math.max(extent.x, extent.y, extent.z) / 2;
      expect(halfExtent).toBeGreaterThan(content.radius * 0.5);
      expect(halfExtent).toBeLessThan(content.radius * 1.3);
      for (const m of meshes) expect(m.geometry.attributes.position!.count).toBeGreaterThan(0);
    });
  }

  it('the enzyme scene reacts to parameters and animates without errors', () => {
    const scene = buildEnzymeScene({ temperature: 37, ph: 7, substrate: 50, denatured: false, ratePercent: 71 });
    for (let i = 0; i < 300; i++) scene.tick?.(i / 60, 1 / 60, false);
    scene.update?.({ temperature: 60, ph: 7, substrate: 100, denatured: true, ratePercent: 0 });
    for (let i = 0; i < 120; i++) scene.tick?.(5 + i / 60, 1 / 60, false);
    scene.update?.({ temperature: 37, ph: 7, substrate: 0, denatured: false, ratePercent: 0 });
    const visibleSubstrates = meshesOf(scene.root).filter((m) => m.visible && m.geometry instanceof THREE.ConeGeometry);
    expect(visibleSubstrates).toHaveLength(0);
    scene.tick?.(10, 1 / 60, true);
  });
});
