import React from 'react';
import ThreeDebrisGlobe from './ThreeDebrisGlobe';

/**
 * DebrisGlobe3D
 * Tactical 3D Orbital Debris & Space Situational Awareness (SSA) Engine:
 * Powered by Three.js WebGL, NASA Blue Marble & Black Marble city lights,
 * 1,200 tracked LEO debris particles, SGP4 conjunction hazard intersection,
 * 3D collision risk ellipsoids, CAM burn deflection, and Kessler cascade simulation.
 */
export default function DebrisGlobe3D({
  debris = {},
  mission = {},
  simulationScenario = 'LIVE',
  onSelectObject = null,
  height = '520px',
}) {
  return (
    <ThreeDebrisGlobe
      debris={debris}
      mission={mission}
      simulationScenario={simulationScenario}
      onSelectObject={onSelectObject}
      height={height}
    />
  );
}
