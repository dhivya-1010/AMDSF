import React from 'react';
import ThreeCoverageGlobe from './ThreeCoverageGlobe';

/**
 * CoverageGlobe3D
 * Tactical 3D Satellite Coverage & Earth Observation Engine:
 * Powered by Three.js WebGL, NASA Blue Marble & Black Marble city lights,
 * volumetric 3D optical/SAR sensor footprint cone, swath corridor ribbon,
 * global ground station network with telemetry laser beams, and target reticle.
 */
export default function CoverageGlobe3D({
  mapData = null,
  coverage = {},
  mission = {},
  height = '500px',
}) {
  return (
    <ThreeCoverageGlobe
      mapData={mapData}
      coverage={coverage}
      mission={mission}
      height={height}
    />
  );
}
