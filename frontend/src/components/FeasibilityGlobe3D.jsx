import React from 'react';
import ThreeFeasibilityGlobe from './ThreeFeasibilityGlobe';

/**
 * FeasibilityGlobe3D
 * Tactical 3D Launch Staging & Propulsion Dynamics Simulator:
 * Powered by Three.js WebGL, NASA Blue Marble & Black Marble city lights,
 * ascending rocket ascent trajectory, dynamic exhaust plume, 3D Van Allen radiation belts,
 * and orbital insertion velocity vectors.
 */
export default function FeasibilityGlobe3D({
  mission = {},
  feasibility = {},
  height = '520px',
}) {
  return (
    <ThreeFeasibilityGlobe
      mission={mission}
      feasibility={feasibility}
      height={height}
    />
  );
}
