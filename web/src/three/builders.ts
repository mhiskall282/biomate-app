// Procedural builders for the teaching models in data/models.ts (no external assets; ADR-0009).
import * as THREE from 'three';
import type { ModelPart } from '../data/modelParts';
import type { SceneContent } from './engine';
import { complement, helixPoints, seededRandom } from './math';

interface MeshOpts {
  opacity?: number;
  shell?: boolean;
  roughness?: number;
  side?: THREE.Side;
}

/** One material per part, so highlighting a part lights all of its meshes and nothing else. */
class Kit {
  readonly root = new THREE.Group();
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  readonly rand: () => number;

  constructor(
    private readonly modelId: string,
    private readonly parts: readonly ModelPart[],
    seed: number,
  ) {
    this.rand = seededRandom(seed);
  }

  material(partId: string, opts: MeshOpts = {}): THREE.MeshStandardMaterial {
    const key = `${partId}|${opts.opacity ?? 1}`;
    let m = this.materials.get(key);
    if (!m) {
      const part = this.parts.find((p) => p.id === partId);
      if (!part) throw new Error(`Unknown part ${partId} in ${this.modelId}`);
      const transparent = (opts.opacity ?? 1) < 1;
      m = new THREE.MeshStandardMaterial({
        color: part.color,
        roughness: opts.roughness ?? 0.55,
        metalness: 0.05,
        transparent,
        opacity: opts.opacity ?? 1,
        depthWrite: !transparent,
        side: opts.side ?? (transparent ? THREE.DoubleSide : THREE.FrontSide),
      });
      this.materials.set(key, m);
    }
    return m;
  }

  mesh(geometry: THREE.BufferGeometry, partId: string, opts: MeshOpts = {}, parent: THREE.Object3D = this.root): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, this.material(partId, opts));
    mesh.userData.partId = partId;
    if (opts.shell) {
      mesh.userData.shell = true;
      mesh.renderOrder = 10; // draw translucent shells after the opaque interior
    }
    parent.add(mesh);
    return mesh;
  }

  /** Many copies of one small geometry (ribosomes etc.) in a single draw call. */
  scatter(geometry: THREE.BufferGeometry, partId: string, positions: THREE.Vector3[]): THREE.InstancedMesh {
    const inst = new THREE.InstancedMesh(geometry, this.material(partId), positions.length);
    const m = new THREE.Matrix4();
    positions.forEach((p, i) => inst.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    inst.instanceMatrix.needsUpdate = true;
    inst.userData.partId = partId;
    this.root.add(inst);
    return inst;
  }

  /** A random point inside a sphere of the given radius (deterministic). */
  pointInSphere(radius: number, avoid?: { center: THREE.Vector3; radius: number }): THREE.Vector3 {
    for (let i = 0; i < 50; i++) {
      const p = new THREE.Vector3(this.rand() * 2 - 1, this.rand() * 2 - 1, this.rand() * 2 - 1);
      if (p.lengthSq() > 1) continue;
      p.multiplyScalar(radius);
      if (avoid && p.distanceTo(avoid.center) < avoid.radius) continue;
      return p;
    }
    return new THREE.Vector3(radius * 0.5, 0, 0);
  }

  randomRotation(obj: THREE.Object3D) {
    obj.rotation.set(this.rand() * Math.PI, this.rand() * Math.PI, this.rand() * Math.PI);
  }
}

function tube(points: THREE.Vector3[], radius: number, segments = 64): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 8, false);
}

function mitochondrionMesh(kit: Kit, partId: string, parent: THREE.Object3D, length: number, radius: number) {
  const g = new THREE.Group();
  kit.mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), partId, {}, g);
  // a hint of cristae as rings
  for (let i = -1; i <= 1; i++) {
    const ring = kit.mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.12, 6, 16), partId, {}, g);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = (i * length) / 3;
  }
  parent.add(g);
  return g;
}

function buildAnimalCell(kit: Kit): SceneContent {
  const nucleusCenter = new THREE.Vector3(0.35, 0.1, 0);
  kit.mesh(new THREE.SphereGeometry(2.2, 48, 32), 'cell-membrane', { opacity: 0.22, shell: true, roughness: 0.2 });
  const nucleus = kit.mesh(new THREE.SphereGeometry(0.72, 32, 24), 'nucleus', { opacity: 0.85 });
  nucleus.position.copy(nucleusCenter);
  const nucleolus = kit.mesh(new THREE.SphereGeometry(0.28, 20, 16), 'nucleolus');
  nucleolus.position.copy(nucleusCenter).add(new THREE.Vector3(0.15, 0.1, 0.2));

  // rough ER: curved sheets wrapped around the nucleus
  for (let i = 0; i < 4; i++) {
    const er = kit.mesh(new THREE.TorusGeometry(0.95 + i * 0.13, 0.045, 8, 48, Math.PI * 1.1), 'rough-er');
    er.position.copy(nucleusCenter);
    er.rotation.set(Math.PI / 2 + i * 0.12, 0, Math.PI * 0.55 + i * 0.1);
  }
  // Golgi: stacked flattened arcs
  for (let i = 0; i < 5; i++) {
    const g = kit.mesh(new THREE.TorusGeometry(0.42 - i * 0.03, 0.05, 8, 32, Math.PI * 0.9), 'golgi');
    g.position.set(-1.05, -0.55 + i * 0.12, 0.45);
    g.rotation.set(Math.PI / 2, 0, -0.6);
    g.scale.set(1, 1, 0.5);
  }
  const avoid = { center: nucleusCenter, radius: 1.35 };
  for (let i = 0; i < 6; i++) {
    const m = mitochondrionMesh(kit, 'mitochondrion', kit.root, 0.38, 0.13);
    m.position.copy(kit.pointInSphere(1.7, avoid));
    kit.randomRotation(m);
  }
  for (let i = 0; i < 4; i++) {
    const l = kit.mesh(new THREE.SphereGeometry(0.13, 16, 12), 'lysosome');
    l.position.copy(kit.pointInSphere(1.75, avoid));
  }
  kit.scatter(
    new THREE.SphereGeometry(0.035, 6, 4),
    'ribosomes',
    Array.from({ length: 120 }, () => kit.pointInSphere(1.95, avoid)),
  );
  return { root: kit.root, radius: 2.3 };
}

function buildPlantCell(kit: Kit): SceneContent {
  kit.mesh(new THREE.BoxGeometry(4.2, 3, 2.6), 'cell-wall', { opacity: 0.28, shell: true });
  kit.mesh(new THREE.BoxGeometry(3.95, 2.78, 2.38), 'cell-membrane', { opacity: 0.18, shell: true });
  const vacuole = kit.mesh(new THREE.SphereGeometry(1, 40, 28), 'vacuole', { opacity: 0.55 });
  vacuole.scale.set(1.55, 1.05, 0.85);
  vacuole.position.set(-0.15, 0, 0);
  const nucleus = kit.mesh(new THREE.SphereGeometry(0.42, 28, 20), 'nucleus');
  nucleus.position.set(1.45, 0.75, 0.55);
  for (let i = 0; i < 12; i++) {
    const c = kit.mesh(new THREE.SphereGeometry(0.2, 16, 12), 'chloroplast');
    c.scale.set(1.5, 0.6, 0.9);
    const side = i % 2 === 0 ? 1 : -1;
    c.position.set(-1.75 + (i % 6) * 0.7, side * (1.05 + kit.rand() * 0.2), -0.6 + kit.rand() * 1.2);
    kit.randomRotation(c);
  }
  for (let i = 0; i < 4; i++) {
    const m = mitochondrionMesh(kit, 'mitochondrion', kit.root, 0.26, 0.09);
    m.position.set(1.6 - i * 0.25, -0.9 + kit.rand() * 0.4, -0.7 + kit.rand() * 1.4);
    kit.randomRotation(m);
  }
  return { root: kit.root, radius: 2.6 };
}

function buildDna(kit: Kit): SceneContent {
  const pairs = 20;
  const radius = 0.9;
  const height = 6;
  const turns = 2;
  const strandA = helixPoints(pairs * 3, { radius, turns, height, phase: 0 }).map((p) => new THREE.Vector3(...p));
  const strandB = helixPoints(pairs * 3, { radius, turns, height, phase: Math.PI }).map((p) => new THREE.Vector3(...p));
  kit.mesh(tube(strandA, 0.09, 160), 'backbone');
  kit.mesh(tube(strandB, 0.09, 160), 'backbone');

  const sequence = 'ATGCGTACCGATTGCAGCTA';
  const ends = (phase: number) => helixPoints(pairs, { radius, turns, height, phase }).map((p) => new THREE.Vector3(...p));
  const a = ends(0);
  const b = ends(Math.PI);
  const partFor = { A: 'adenine', T: 'thymine', G: 'guanine', C: 'cytosine' } as const;
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pairs; i++) {
    const base = (sequence[i % sequence.length] ?? 'A') as 'A' | 'T' | 'G' | 'C';
    const pa = a[i]!;
    const pb = b[i]!;
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    for (const [from, letter] of [
      [pa, base],
      [pb, complement(base)],
    ] as const) {
      const dir = mid.clone().sub(from);
      const len = dir.length() * 0.9;
      const rung = kit.mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 8), partFor[letter]);
      rung.position.copy(from).add(dir.clone().multiplyScalar(0.5));
      rung.quaternion.setFromUnitVectors(up, dir.normalize());
    }
    const bond = kit.mesh(new THREE.SphereGeometry(0.055, 8, 6), 'hydrogen-bonds');
    bond.position.copy(mid);
  }
  return { root: kit.root, radius: 3.3 };
}

function buildChloroplast(kit: Kit): SceneContent {
  const outer = kit.mesh(new THREE.SphereGeometry(1, 48, 32), 'outer-membrane', { opacity: 0.2, shell: true });
  outer.scale.set(2.6, 1.15, 1.35);
  const inner = kit.mesh(new THREE.SphereGeometry(1, 48, 32), 'inner-membrane', { opacity: 0.22, shell: true });
  inner.scale.set(2.45, 1.02, 1.22);
  const stroma = kit.mesh(new THREE.SphereGeometry(1, 32, 24), 'stroma', { opacity: 0.12, shell: true });
  stroma.scale.set(2.3, 0.92, 1.1);
  const grana: THREE.Vector3[] = [];
  for (let gx = -1.5; gx <= 1.5; gx += 0.75) {
    for (const gz of [-0.4, 0.4]) {
      const center = new THREE.Vector3(gx, 0, gz + (gx % 1.5 === 0 ? 0.1 : -0.1));
      grana.push(center);
      const stack = 4 + Math.floor(kit.rand() * 3);
      for (let s = 0; s < stack; s++) {
        const disc = kit.mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 20), 'granum');
        disc.position.set(center.x, (s - stack / 2) * 0.1, center.z);
      }
    }
  }
  for (let i = 0; i < grana.length - 1; i++) {
    const p = grana[i]!;
    const q = grana[i + 1]!;
    const len = p.distanceTo(q);
    const lam = kit.mesh(new THREE.BoxGeometry(len, 0.025, 0.08), 'lamella');
    lam.position.copy(p).add(q).multiplyScalar(0.5);
    lam.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x);
  }
  const starch = kit.mesh(new THREE.SphereGeometry(0.22, 20, 16), 'starch');
  starch.position.set(1.85, -0.35, 0.2);
  starch.scale.set(1.3, 0.8, 1);
  return { root: kit.root, radius: 2.8 };
}

function buildMitochondrion(kit: Kit): SceneContent {
  const outer = kit.mesh(new THREE.CapsuleGeometry(1, 3, 12, 32), 'outer-membrane', { opacity: 0.22, shell: true });
  outer.rotation.z = Math.PI / 2;
  const matrix = kit.mesh(new THREE.CapsuleGeometry(0.9, 2.85, 12, 32), 'matrix', { opacity: 0.15, shell: true });
  matrix.rotation.z = Math.PI / 2;
  // cristae: folded plates alternating from the top and bottom of the inner membrane
  for (let i = 0; i < 9; i++) {
    const x = -1.9 + i * 0.47;
    const fromTop = i % 2 === 0;
    const plate = kit.mesh(new THREE.BoxGeometry(0.07, 1.15, 1.5), 'cristae');
    plate.position.set(x, fromTop ? 0.3 : -0.3, 0);
    const fold = kit.mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 12), 'cristae');
    fold.rotation.x = Math.PI / 2;
    fold.position.set(x, fromTop ? -0.28 : 0.28, 0);
  }
  for (const x of [-1.2, 1.1]) {
    const loop = kit.mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 32), 'mt-dna');
    loop.position.set(x, 0, 0.45);
  }
  kit.scatter(
    new THREE.SphereGeometry(0.04, 6, 4),
    'ribosomes',
    Array.from({ length: 40 }, () => {
      const p = kit.pointInSphere(0.75);
      return new THREE.Vector3(p.x * 2.6, p.y, p.z);
    }),
  );
  return { root: kit.root, radius: 2.6 };
}

function buildBacteriophage(kit: Kit): SceneContent {
  const head = kit.mesh(new THREE.IcosahedronGeometry(0.85, 0), 'capsid', { opacity: 0.45, shell: true, roughness: 0.35 });
  head.position.y = 1.7;
  head.scale.set(1, 1.25, 1);
  // coiled DNA inside the head
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = t * Math.PI * 14;
    const r = 0.45 * Math.sin(Math.PI * t) + 0.05;
    coil.push(new THREE.Vector3(Math.cos(a) * r, 1.15 + t * 1.1, Math.sin(a) * r));
  }
  kit.mesh(tube(coil, 0.035, 240), 'genome');
  const collar = kit.mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.14, 24), 'collar');
  collar.position.y = 0.72;
  const sheath = kit.mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.5, 24), 'sheath');
  sheath.position.y = -0.1;
  for (let i = 0; i < 7; i++) {
    const ring = kit.mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 24), 'sheath');
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.55 - i * 0.2;
  }
  const plate = kit.mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 6), 'base-plate');
  plate.position.y = -0.9;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const start = dir.clone().multiplyScalar(0.4).setY(-0.9);
    const knee = dir.clone().multiplyScalar(1.15).setY(-0.55);
    const foot = dir.clone().multiplyScalar(1.45).setY(-1.65);
    kit.mesh(tube([start, knee, foot], 0.035, 24), 'tail-fibres');
  }
  return { root: kit.root, radius: 2.5 };
}

function buildNeuron(kit: Kit): SceneContent {
  const soma = kit.mesh(new THREE.IcosahedronGeometry(0.6, 3), 'cell-body');
  soma.position.set(-2.6, 0, 0);
  soma.scale.set(1, 0.85, 0.9);
  const nucleus = kit.mesh(new THREE.SphereGeometry(0.25, 20, 16), 'nucleus');
  nucleus.position.set(-2.55, 0.05, 0.42);
  // dendrites: branching tubes from the cell body
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const dir = new THREE.Vector3(-Math.abs(Math.cos(a)) - 0.2, Math.sin(a), Math.cos(a) * 0.6).normalize();
    const base = new THREE.Vector3(-2.6, 0, 0);
    const mid = base.clone().add(dir.clone().multiplyScalar(1.0));
    const tip = base.clone().add(dir.clone().multiplyScalar(1.7)).add(new THREE.Vector3(0, kit.rand() * 0.3 - 0.15, 0));
    kit.mesh(tube([base, mid, tip], 0.06, 20), 'dendrites');
    const branch = mid.clone().add(new THREE.Vector3(-0.3, 0.35 * Math.sign(Math.sin(a) || 1), 0.2));
    kit.mesh(tube([mid, branch], 0.035, 10), 'dendrites');
  }
  // axon along +x with myelin segments and nodes of Ranvier
  const axonStart = new THREE.Vector3(-2.0, 0, 0);
  const axonEnd = new THREE.Vector3(2.6, 0, 0);
  kit.mesh(tube([axonStart, new THREE.Vector3(0.3, 0.05, 0), axonEnd], 0.06, 40), 'axon');
  const segments = 5;
  for (let i = 0; i < segments; i++) {
    const x = -1.55 + i * 0.8;
    const myelin = kit.mesh(new THREE.CapsuleGeometry(0.15, 0.48, 6, 16), 'myelin');
    myelin.rotation.z = Math.PI / 2;
    myelin.position.set(x, 0.02, 0);
    if (i < segments - 1) {
      const node = kit.mesh(new THREE.TorusGeometry(0.075, 0.03, 8, 16), 'nodes');
      node.rotation.y = Math.PI / 2;
      node.position.set(x + 0.4, 0.02, 0);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = -0.9 + i * 0.6;
    const tip = new THREE.Vector3(3.3, Math.sin(a) * 0.7, Math.cos(a) * 0.4 - 0.2);
    kit.mesh(tube([axonEnd, axonEnd.clone().lerp(tip, 0.5).setY(tip.y * 0.6), tip], 0.035, 12), 'terminals');
    const knob = kit.mesh(new THREE.SphereGeometry(0.09, 12, 8), 'terminals');
    knob.position.copy(tip);
  }
  return { root: kit.root, radius: 3.4 };
}

const BUILDERS: Record<string, (kit: Kit) => SceneContent> = {
  'animal-cell': buildAnimalCell,
  'plant-cell': buildPlantCell,
  dna: buildDna,
  chloroplast: buildChloroplast,
  mitochondrion: buildMitochondrion,
  bacteriophage: buildBacteriophage,
  neuron: buildNeuron,
};

export function hasBuilder(modelId: string): boolean {
  return modelId in BUILDERS;
}

export function buildModel(modelId: string, parts: readonly ModelPart[]): SceneContent {
  const builder = BUILDERS[modelId];
  if (!builder) throw new Error(`No 3D builder for ${modelId}`);
  return builder(new Kit(modelId, parts, 1234));
}
