import { useEffect, useRef, useState } from 'react';
import { createViewer, WebGLUnavailableError, type SceneContent, type Viewer } from './engine';

interface Options<P> {
  build: () => SceneContent<P>;
  autoRotate: boolean;
  interactive: boolean;
  onPick?: (partId: string) => void;
}

/**
 * Mounts a three.js viewer into the returned container ref and disposes it on unmount.
 * `buildKey` identifies the scene: the viewer is rebuilt only when it changes.
 */
export function useViewer<P>(buildKey: string, options: Options<P>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer<P> | null>(null);
  const optionsRef = useRef(options);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let viewer: Viewer<P> | null = null;
    try {
      const o = optionsRef.current;
      viewer = createViewer<P>(el, {
        build: o.build,
        autoRotate: o.autoRotate,
        interactive: o.interactive,
        onPick: o.onPick ? (id) => optionsRef.current.onPick?.(id) : undefined,
      });
      viewerRef.current = viewer;
    } catch (err) {
      if (!(err instanceof WebGLUnavailableError)) console.error('3D view failed to start', err);
      // Reported asynchronously: state is not set synchronously inside the effect.
      void Promise.resolve().then(() => setUnavailable(true));
    }
    return () => {
      viewer?.dispose();
      viewerRef.current = null;
    };
  }, [buildKey]);

  return { containerRef, viewerRef, unavailable };
}
