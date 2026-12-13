import { useEffect } from 'react';
import { partsFor } from '../data/modelParts';
import { buildModel } from './builders';
import { useViewer } from './useViewer';

export interface ModelCanvasProps {
  modelId: string;
  label: string;
  selectedPart?: string | null;
  onSelectPart?: (partId: string) => void;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
}

/** Renders one procedural teaching model. Loaded lazily (three.js lives in this chunk). */
export default function ModelCanvas({
  modelId,
  label,
  selectedPart = null,
  onSelectPart,
  autoRotate = true,
  interactive = true,
  className = 'viewer3d',
}: ModelCanvasProps) {
  const { containerRef, viewerRef, unavailable } = useViewer(modelId, {
    build: () => buildModel(modelId, partsFor(modelId)),
    autoRotate,
    interactive,
    onPick: onSelectPart,
  });

  useEffect(() => {
    viewerRef.current?.highlight(selectedPart);
  }, [selectedPart, viewerRef]);

  if (unavailable) {
    return (
      <p className="viewer3d-fallback" role="note">
        3D view isn&apos;t available on this device. Use the list of parts below instead.
      </p>
    );
  }
  return <div ref={containerRef} className={className} role="img" aria-label={label} />;
}
