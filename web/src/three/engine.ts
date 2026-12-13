// Shared three.js viewer: renderer lifecycle, orbit controls, picking, pausing and disposal (ADR-0009).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { capPixelRatio, isTap } from './math';

export class WebGLUnavailableError extends Error {
  constructor() {
    super('WebGL is not available on this device.');
    this.name = 'WebGLUnavailableError';
  }
}

/** What a scene builder returns. `update` receives live parameters (e.g. lab slider values). */
export interface SceneContent<P = undefined> {
  root: THREE.Object3D;
  /** Rough radius of the content, used to frame the camera. */
  radius: number;
  tick?: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  update?: (params: P) => void;
}

export interface ViewerOptions<P> {
  build: () => SceneContent<P>;
  autoRotate: boolean;
  interactive: boolean;
  onPick?: (partId: string) => void;
}

export interface Viewer<P> {
  highlight: (partId: string | null) => void;
  update: (params: P) => void;
  dispose: () => void;
}

const reducedMotionQuery = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Meshes tagged with userData.partId are pickable/highlightable; userData.shell marks translucent outer layers. */
export function partIdOf(object: THREE.Object3D | null): string | undefined {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) {
    const id = o.userData.partId as unknown;
    if (typeof id === 'string') return id;
  }
  return undefined;
}

function isShell(object: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (o.userData.shell === true) return true;
  return false;
}

export function createViewer<P = undefined>(container: HTMLElement, opts: ViewerOptions<P>): Viewer<P> {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  } catch {
    throw new WebGLUnavailableError();
  }
  renderer.setPixelRatio(capPixelRatio(window.devicePixelRatio));
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = opts.interactive ? 'none' : 'pan-y';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334433, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 6, 5);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x99ccff, 0.8);
  rim.position.set(-5, -2, -4);
  scene.add(rim);

  const content = opts.build();
  scene.add(content.root);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 200);
  const distance = content.radius * 2.6;
  camera.position.set(distance * 0.55, distance * 0.35, distance * 0.8);
  camera.lookAt(0, 0, 0);

  const reducedMotion = reducedMotionQuery();
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = opts.interactive;
  controls.enableRotate = opts.interactive;
  controls.minDistance = content.radius * 1.2;
  controls.maxDistance = content.radius * 5;
  controls.autoRotate = opts.autoRotate && !reducedMotion;
  controls.autoRotateSpeed = 1.2;

  // --- sizing
  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : undefined;
  resizeObserver?.observe(container);

  // --- render loop, paused when off-screen or the tab is hidden
  const timer = new THREE.Timer();
  let elapsed = 0;
  let frame = 0;
  let onScreen = true;
  const loop = (now: number) => {
    frame = 0;
    const delta = Math.min(timer.update(now).getDelta(), 0.1);
    elapsed += delta;
    content.tick?.(elapsed, delta, reducedMotion);
    controls.update(delta);
    renderer.render(scene, camera);
    schedule();
  };
  const schedule = () => {
    if (frame === 0 && onScreen && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const pause = () => {
    if (frame !== 0) cancelAnimationFrame(frame);
    frame = 0;
  };
  const resume = () => {
    timer.update(); // drop the time spent paused
    schedule();
  };
  const intersection =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          onScreen = entries.some((e) => e.isIntersecting);
          if (onScreen) resume();
          else pause();
        })
      : undefined;
  intersection?.observe(container);
  const onVisibility = () => (document.hidden ? pause() : resume());
  document.addEventListener('visibilitychange', onVisibility);
  renderer.render(scene, camera);
  schedule();

  // --- picking (tap, not drag)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down: { x: number; y: number } | undefined;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    if (!down || !opts.onPick || !isTap(down, { x: e.clientX, y: e.clientY })) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(content.root, true).filter((h) => partIdOf(h.object));
    // Prefer an inner part over a translucent shell (e.g. the cell membrane) in front of it.
    const hit = hits.find((h) => !isShell(h.object)) ?? hits[0];
    const id = hit ? partIdOf(hit.object) : undefined;
    if (id) opts.onPick(id);
  };
  if (opts.onPick) {
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
  }

  // --- highlight: emissive glow on the selected part's materials
  const highlight = (partId: string | null) => {
    content.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh)) return;
      const id = partIdOf(o);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;
        const selected = partId !== null && id === partId;
        m.emissive.set(selected ? m.color : 0x000000);
        m.emissiveIntensity = selected ? 0.55 : 0;
      }
    });
  };

  const dispose = () => {
    pause();
    document.removeEventListener('visibilitychange', onVisibility);
    resizeObserver?.disconnect();
    intersection?.disconnect();
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerup', onUp);
    controls.dispose();
    timer.dispose();
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh || o instanceof THREE.Line) {
        geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
    canvas.remove();
  };

  return { highlight, update: (p: P) => content.update?.(p), dispose };
}
