import React from 'react';
import PhotorealisticSunCanvas from './PhotorealisticSunCanvas';

/**
 * SunSolarStormSimulator
 * Photorealistic Heliophysics & Space Weather Simulator:
 * Powered by high-resolution NASA Solar Dynamics Observatory (SDO) 304Å/171Å imaging,
 * dynamic boiling plasma granulation, volumetric coronal scattering, Parker Solar Probe perihelion orbit,
 * and terrestrial magnetospheric bow shock at 1.0 AU.
 */
export default function SunSolarStormSimulator({
  simulationScenario = 'LIVE',
  weatherData = {},
}) {
  return (
    <PhotorealisticSunCanvas
      simulationScenario={simulationScenario}
      weatherData={weatherData}
    />
  );
}
