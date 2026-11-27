import React from 'react';
import ThreeEarthGlobe from './ThreeEarthGlobe';

/**
 * OrbitalEllipsePreview
 * Ultra-Photorealistic 3D Keplerian Orbital Ellipse Simulator for Mission Planning:
 * Powered by Three.js WebGL, NASA Blue Marble & Black Marble city lights,
 * Rayleigh atmospheric scattering limb, 3D cloud layer, 3D cislunar Moon,
 * and parameterized Keplerian orbit ring with dynamic altitude and inclination.
 */
export default function OrbitalEllipsePreview({ form = {} }) {
  const altKm = Number(form.orbit_altitude) || 550;
  const incDeg = Number(form.orbit_inclination) || 97.6;

  return (
    <ThreeEarthGlobe
      mission={{
        mission_id: form.mission_name || 'MISSION-TARGET',
        orbit: {
          altitude_km: altKm,
          inclination_deg: incDeg,
        },
      }}
      orbitAltitude={altKm}
      orbitInclination={incDeg}
      showOrbits={true}
      height="480px"
    />
  );
}
