import React from 'react';
import ThreeEarthGlobe from './ThreeEarthGlobe';

/**
 * ArchitectureGlobe3D
 * Tactical 3D Pipeline Architecture Globe:
 * Powered by Three.js WebGL, NASA Blue Marble & Black Marble city lights,
 * multi-spectral starfield, 3D cislunar Moon, Rayleigh atmosphere,
 * and integrated cross-domain orbital ephemeris.
 */
export default function ArchitectureGlobe3D() {
  return (
    <ThreeEarthGlobe
      mission={{
        mission_id: 'AMDSF-PIPELINE-CORE',
        orbit: {
          altitude_km: 550,
          inclination_deg: 97.6,
        },
      }}
      orbitAltitude={550}
      orbitInclination={97.6}
      showOrbits={true}
      height="500px"
    />
  );
}
