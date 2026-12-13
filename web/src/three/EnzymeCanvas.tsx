import { useEffect } from 'react';
import { buildEnzymeScene, type EnzymeParams } from './enzyme';
import { useViewer } from './useViewer';

/** 3D enzyme–substrate view for the Enzyme lab. Loaded lazily. */
export default function EnzymeCanvas(props: EnzymeParams & { label: string }) {
  const { label, ...params } = props;
  const { temperature, ph, substrate, denatured, ratePercent } = params;
  const { containerRef, viewerRef, unavailable } = useViewer<EnzymeParams>('enzyme', {
    build: () => buildEnzymeScene({ temperature, ph, substrate, denatured, ratePercent }),
    autoRotate: false,
    interactive: true,
  });

  useEffect(() => {
    viewerRef.current?.update({ temperature, ph, substrate, denatured, ratePercent });
  }, [temperature, ph, substrate, denatured, ratePercent, viewerRef]);

  if (unavailable) {
    return <p className="viewer3d-fallback" role="note">3D view isn&apos;t available on this device.</p>;
  }
  return <div ref={containerRef} className="viewer3d viewer3d-enzyme" role="img" aria-label={label} />;
}
