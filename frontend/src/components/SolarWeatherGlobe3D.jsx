import React from 'react';
import ThreeEarthGlobe from './ThreeEarthGlobe';

/**
 * SolarWeatherGlobe3D
 * Planetary Heliophysics & Geomagnetic Defense 3D Globe:
 * Powered by Three.js WebGL, NASA Blue Marble & Black Marble city lights,
 * Rayleigh limb scattering atmosphere, 3D concentric cloud layer,
 * and real-time orbital mission track through the Van Allen radiation zones.
 */
export default function SolarWeatherGlobe3D({
  weather = {},
  mission = {},
  simulationScenario = 'LIVE',
  height = '500px',
}) {
  const alt = mission?.orbit?.altitude_km ?? 550;
  const inc = mission?.orbit?.inclination_deg ?? 97.6;

  return (
    <ThreeEarthGlobe
      mission={mission}
      orbitAltitude={alt}
      orbitInclination={inc}
      showOrbits={true}
      showMagnetosphere={true}
      showAuroralOvals={true}
      height={height}
    />
  );
}
