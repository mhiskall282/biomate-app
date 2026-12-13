// 3D enzyme–substrate scene for the Enzyme lab: substrates (orange wedges) diffuse toward the
// enzyme's active site, bind, and leave as two products. Heat/pH distort the active site;
// when denatured the substrate no longer fits and bounces off. Simplified teaching model.
import * as THREE from 'three';
import type { SceneContent } from './engine';
import { enzymeDistortion, molecularSpeed, seededRandom, substrateCount } from './math';

export interface EnzymeParams {
  temperature: number;
  ph: number;
  substrate: number;
  denatured: boolean;
  ratePercent: number;
}

type Phase = 'approach' | 'bound' | 'leaving' | 'bounce';

interface Molecule {
  mesh: THREE.Mesh;
  products: [THREE.Mesh, THREE.Mesh];
  start: THREE.Vector3;
  phase: Phase;
  t: number;
  /** direction products fly off in */
  exit: THREE.Vector3;
}

const SITE = new THREE.Vector3(0, 0, 1.05);
const MAX_SUBSTRATES = 10;

export function buildEnzymeScene(initial: EnzymeParams): SceneContent<EnzymeParams> {
  const rand = seededRandom(7);
  const root = new THREE.Group();
  let params = initial;

  // Indexed sphere + noise derived from position, so vertices shared between faces (and the UV seam)
  // always move together and the surface deforms smoothly instead of splitting into shards.
  const enzymeGeo = new THREE.SphereGeometry(1.15, 48, 32);
  const basePositions = Float32Array.from(enzymeGeo.attributes.position!.array);
  const noise = new Float32Array(basePositions.length / 3);
  for (let i = 0; i < noise.length; i++) {
    const x = basePositions[i * 3]!;
    const y = basePositions[i * 3 + 1]!;
    const z = basePositions[i * 3 + 2]!;
    noise[i] = Math.sin(x * 4.1 + y * 2.3) * Math.cos(z * 3.7 - x * 1.9) + 0.5 * Math.sin(y * 6.3 + z * 5.1);
  }
  // carve the active-site pocket on the +z side
  const pos = enzymeGeo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().normalize().distanceTo(new THREE.Vector3(0, 0, 1));
    if (d < 0.45) v.multiplyScalar(1 - (0.45 - d) * 0.9);
    basePositions[i * 3] = v.x;
    basePositions[i * 3 + 1] = v.y;
    basePositions[i * 3 + 2] = v.z;
  }
  const enzymeMat = new THREE.MeshStandardMaterial({ color: '#2e86c1', roughness: 0.6 });
  const enzyme = new THREE.Mesh(enzymeGeo, enzymeMat);
  root.add(enzyme);

  const siteMat = new THREE.MeshStandardMaterial({ color: '#85c1e9', roughness: 0.4 });
  const site = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 32), siteMat);
  site.position.copy(SITE).setZ(0.92);
  root.add(site);

  const substrateGeo = new THREE.ConeGeometry(0.2, 0.34, 4);
  substrateGeo.rotateX(Math.PI / 2); // point toward the site
  const substrateMat = new THREE.MeshStandardMaterial({ color: '#e67e22', roughness: 0.5 });
  const productGeo = new THREE.SphereGeometry(0.11, 12, 8);
  const productMat = new THREE.MeshStandardMaterial({ color: '#f4d03f', roughness: 0.5 });

  const randomStart = () => {
    const dir = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 0.8 + 0.4).normalize();
    return dir.multiplyScalar(3.2 + rand() * 0.6);
  };
  const molecules: Molecule[] = Array.from({ length: MAX_SUBSTRATES }, () => {
    const mesh = new THREE.Mesh(substrateGeo, substrateMat);
    const p1 = new THREE.Mesh(productGeo, productMat);
    const p2 = new THREE.Mesh(productGeo, productMat);
    p1.visible = p2.visible = false;
    root.add(mesh, p1, p2);
    const m: Molecule = { mesh, products: [p1, p2], start: randomStart(), phase: 'approach', t: rand(), exit: new THREE.Vector3() };
    return m;
  });

  let siteBusy = false;
  let distortion = 0;

  const applyShape = (wobble: number) => {
    const p = enzymeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + noise[i]! * (distortion * 0.22 + wobble);
      p.setXYZ(i, basePositions[i * 3]! * k, basePositions[i * 3 + 1]! * k, basePositions[i * 3 + 2]! * k);
    }
    p.needsUpdate = true;
    enzymeGeo.computeVertexNormals();
  };

  const update = (next: EnzymeParams) => {
    params = next;
    distortion = enzymeDistortion(next.temperature, next.ph, next.denatured);
    siteMat.color.set(next.denatured ? '#7f8c8d' : '#85c1e9');
    site.scale.set(1 + distortion * 0.5, 1 - distortion * 0.45, 1);
    site.rotation.z = distortion * 0.9;
    const visibleCount = substrateCount(next.substrate, MAX_SUBSTRATES);
    molecules.forEach((m, i) => {
      const show = i < visibleCount;
      m.mesh.visible = show && m.phase !== 'leaving';
      if (!show) {
        m.products.forEach((p) => (p.visible = false));
        if (m.phase === 'bound') siteBusy = false;
        m.phase = 'approach';
        m.t = rand() * 0.5;
      }
    });
    applyShape(0);
  };
  update(initial);

  const tmp = new THREE.Vector3();
  const tick = (elapsed: number, delta: number, reducedMotion: boolean) => {
    if (reducedMotion) {
      // Static illustration: one substrate sitting in (or rejected from) the site.
      const first = molecules[0]!;
      first.mesh.position.copy(SITE).add(new THREE.Vector3(0, 0, params.denatured ? 0.9 : 0.15));
      return;
    }
    if (params.denatured) applyShape(Math.sin(elapsed * 6) * 0.025);
    const speed = molecularSpeed(params.temperature) * delta * 0.35;
    const bindTime = 0.25 + (1 - params.ratePercent / 100) * 1.4;
    const visibleCount = substrateCount(params.substrate, MAX_SUBSTRATES);
    for (let i = 0; i < visibleCount; i++) {
      const m = molecules[i]!;
      switch (m.phase) {
        case 'approach': {
          m.t += speed;
          m.mesh.visible = true;
          // wander a little on the way in (Brownian-ish)
          tmp.copy(m.start).lerp(SITE.clone().add(new THREE.Vector3(0, 0, 0.12)), Math.min(1, m.t));
          tmp.x += Math.sin(elapsed * 2 + i) * 0.08 * (1 - m.t);
          tmp.y += Math.cos(elapsed * 1.7 + i) * 0.08 * (1 - m.t);
          m.mesh.position.copy(tmp);
          m.mesh.lookAt(SITE);
          if (m.t >= 1) {
            const fits = !params.denatured && params.ratePercent > 0 && !siteBusy;
            if (fits) {
              m.phase = 'bound';
              m.t = 0;
              siteBusy = true;
            } else {
              m.phase = 'bounce';
              m.t = 0;
            }
          }
          break;
        }
        case 'bound': {
          m.t += delta / bindTime;
          m.mesh.position.copy(SITE).add(new THREE.Vector3(0, 0, 0.1));
          if (m.t >= 1) {
            siteBusy = false;
            m.phase = 'leaving';
            m.t = 0;
            m.mesh.visible = false;
            m.exit.set(rand() * 2 - 1, rand() * 2 - 1, 1).normalize();
            m.products.forEach((p) => {
              p.visible = true;
              p.position.copy(SITE);
            });
          }
          break;
        }
        case 'leaving': {
          m.t += speed * 1.4;
          const [a, b] = m.products;
          const off = new THREE.Vector3(m.exit.y, -m.exit.x, 0).multiplyScalar(0.35 * m.t);
          a.position.copy(SITE).addScaledVector(m.exit, m.t * 3).add(off);
          b.position.copy(SITE).addScaledVector(m.exit, m.t * 3).sub(off);
          if (m.t >= 1) {
            a.visible = b.visible = false;
            m.start = randomStart();
            m.phase = 'approach';
            m.t = 0;
          }
          break;
        }
        case 'bounce': {
          m.t += speed * 1.2;
          m.mesh.position.copy(SITE).add(new THREE.Vector3(0, 0, 0.12)).lerp(m.start, Math.min(1, m.t));
          m.mesh.rotation.x += delta * 4;
          if (m.t >= 1) {
            m.start = randomStart();
            m.phase = 'approach';
            m.t = 0;
          }
          break;
        }
      }
    }
  };

  return { root, radius: 2.2, tick, update };
}
