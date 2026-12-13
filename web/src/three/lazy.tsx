// Lazy entry points: three.js is only downloaded when a 3D view is shown (separate chunk,
// precached by the service worker so it also works offline).
import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';

const ModelCanvas = lazy(() => import('./ModelCanvas'));
const EnzymeCanvas = lazy(() => import('./EnzymeCanvas'));
const ModelsPage = lazy(() => import('../pages/Models').then((m) => ({ default: m.Models })));
const ModelDetailPage = lazy(() => import('../pages/Models').then((m) => ({ default: m.ModelDetail })));

/** Keeps a failed 3D chunk load (e.g. first visit while offline) from breaking the page. */
class ThreeBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D view could not load', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const loading = <div className="viewer3d viewer3d-loading" aria-hidden="true" />;
const failed = (
  <p className="viewer3d-fallback" role="note">
    The 3D view couldn&apos;t load. Check your connection and reload.
  </p>
);

export function Model3D(props: ComponentProps<typeof ModelCanvas>) {
  return (
    <ThreeBoundary fallback={failed}>
      <Suspense fallback={loading}>
        <ModelCanvas {...props} />
      </Suspense>
    </ThreeBoundary>
  );
}

export function Enzyme3D(props: ComponentProps<typeof EnzymeCanvas>) {
  return (
    <ThreeBoundary fallback={failed}>
      <Suspense fallback={loading}>
        <EnzymeCanvas {...props} />
      </Suspense>
    </ThreeBoundary>
  );
}

/** Small rotating DNA for the Home page. Renders nothing if 3D can't load. */
export function DnaHero() {
  return (
    <ThreeBoundary fallback={null}>
      <Suspense fallback={<div className="viewer3d viewer3d-hero" aria-hidden="true" />}>
        <ModelCanvas
          modelId="dna"
          label="Rotating 3D model of a DNA double helix"
          interactive={false}
          autoRotate
          className="viewer3d viewer3d-hero"
        />
      </Suspense>
    </ThreeBoundary>
  );
}

const pageLoading = <p className="muted" role="status">Loading…</p>;

/** Route element for /models (gallery page is code-split). */
export function ModelsRoute() {
  return (
    <ThreeBoundary fallback={failed}>
      <Suspense fallback={pageLoading}>
        <ModelsPage />
      </Suspense>
    </ThreeBoundary>
  );
}

/** Route element for /models/:modelId (code-split). */
export function ModelDetailRoute() {
  return (
    <ThreeBoundary fallback={failed}>
      <Suspense fallback={pageLoading}>
        <ModelDetailPage />
      </Suspense>
    </ThreeBoundary>
  );
}
