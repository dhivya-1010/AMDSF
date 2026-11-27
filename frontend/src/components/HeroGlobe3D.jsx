import React from 'react';
import PhotorealisticEarthCanvas from './PhotorealisticEarthCanvas';

/**
 * HeroGlobe3D
 * Photorealistic Space Mission Control 3D Earth Globe:
 * Powered by NASA Blue Marble satellite photography, physically-based atmospheric
 * Rayleigh scattering limb, dynamic ocean sun-glint, NASA Black Marble night-side city lights,
 * drifting cloud systems with ground shadows, and cislunar celestial Moon.
 */
export default function HeroGlobe3D({ mission = {} }) {
  const alt = mission?.orbit?.altitude_km ?? 550;
  const inc = mission?.orbit?.inclination_deg ?? 97.6;
  const orbType = mission?.orbit?.type || 'SSO';

  return (
    <PhotorealisticEarthCanvas
      mission={mission}
      orbitType={orbType}
      orbitAltitude={alt}
      orbitInclination={inc}
      showOrbits={true}
    />
  );
}
