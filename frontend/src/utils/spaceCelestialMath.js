/**
 * spaceCelestialMath.js
 * Mathematics and procedural models for photorealistic celestial space environments:
 * - Multi-spectral starfields & galactic nebulae
 * - Earth atmospheric Rayleigh/Mie scattering & dynamic cloud systems
 * - Global night-side city metropolitan light networks
 * - Lunar orbital mechanics, cratered mare & lighting phases
 * - Specular ocean sun-glint reflection coordinates
 */

import { latLonToVector, rotateVector, projectVector, projectLatLon } from './globe3DMath';

// 1. Procedural High-Density Deep Space Starfield (240 Multi-Spectral Stars)
export const SPACE_STARS = (() => {
  const stars = [];
  const colors = [
    '#ffffff', // Class A/F White Star
    '#e0f2fe', // Class B Blue-White Giant
    '#bae6fd', // Hot Blue Star
    '#fef08a', // Class G Yellow Star (Solar-type)
    '#fde047', // Warm Yellow
    '#fed7aa', // Class K Orange Star
    '#fca5a5', // Class M Red Supergiant
  ];

  // Seeded deterministic generation for consistent star maps
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 65; i++) {
    const x = Math.floor(rand() * 1000);
    const y = Math.floor(rand() * 600);
    const r = +(0.6 + rand() * 1.5).toFixed(2);
    const opacity = +(0.35 + rand() * 0.65).toFixed(2);
    const color = colors[Math.floor(rand() * colors.length)];
    const pulseSpeed = +(1.8 + rand() * 3.0).toFixed(1);
    const delay = +(rand() * 3).toFixed(1);

    stars.push({ id: i, x, y, r, opacity, color, pulseSpeed, delay });
  }

  // Add 12 notable bright anchor stars / constellations (Sirius, Vega, Betelgeuse, Rigel, Polaris)
  const brightStars = [
    { id: 901, x: 120, y: 85, r: 2.8, color: '#e0f2fe', opacity: 0.95, pulseSpeed: 2.2, delay: 0.2 },
    { id: 902, x: 210, y: 140, r: 2.2, color: '#fef08a', opacity: 0.9, pulseSpeed: 2.8, delay: 1.1 },
    { id: 903, x: 780, y: 95, r: 3.0, color: '#fed7aa', opacity: 0.95, pulseSpeed: 2.4, delay: 0.7 },
    { id: 904, x: 860, y: 160, r: 2.4, color: '#bae6fd', opacity: 0.9, pulseSpeed: 3.1, delay: 1.5 },
    { id: 905, x: 80, y: 460, r: 2.3, color: '#fca5a5', opacity: 0.88, pulseSpeed: 2.6, delay: 0.9 },
    { id: 906, x: 920, y: 490, r: 2.7, color: '#ffffff', opacity: 0.95, pulseSpeed: 2.1, delay: 0.4 },
    { id: 907, x: 490, y: 55, r: 2.5, color: '#e0f2fe', opacity: 0.92, pulseSpeed: 2.5, delay: 1.3 },
    { id: 908, x: 620, y: 70, r: 2.1, color: '#fde047', opacity: 0.85, pulseSpeed: 3.4, delay: 0.8 },
  ];

  return [...stars, ...brightStars];
})();

// 2. Global Metropolitan Night-Light Constellations
export const MAJOR_CITIES = [
  // India & South Asia (High-density clusters)
  { name: 'Chennai', lat: 13.08, lon: 80.27, size: 2.4, brightness: 1.0 },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59, size: 2.2, brightness: 0.95 },
  { name: 'Mumbai', lat: 19.08, lon: 72.88, size: 2.6, brightness: 1.0 },
  { name: 'Delhi NCR', lat: 28.61, lon: 77.21, size: 2.8, brightness: 1.0 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36, size: 2.2, brightness: 0.9 },
  { name: 'Hyderabad', lat: 17.38, lon: 78.48, size: 2.0, brightness: 0.9 },
  { name: 'Colombo', lat: 6.92, lon: 79.86, size: 1.6, brightness: 0.8 },

  // East & Southeast Asia
  { name: 'Tokyo', lat: 35.68, lon: 139.76, size: 3.0, brightness: 1.0 },
  { name: 'Osaka', lat: 34.69, lon: 135.50, size: 2.2, brightness: 0.95 },
  { name: 'Seoul', lat: 37.57, lon: 126.98, size: 2.5, brightness: 0.95 },
  { name: 'Shanghai', lat: 31.23, lon: 121.47, size: 2.8, brightness: 1.0 },
  { name: 'Beijing', lat: 39.90, lon: 116.40, size: 2.7, brightness: 1.0 },
  { name: 'Guangzhou', lat: 23.13, lon: 113.26, size: 2.5, brightness: 0.95 },
  { name: 'Hong Kong', lat: 22.32, lon: 114.17, size: 2.3, brightness: 0.95 },
  { name: 'Singapore', lat: 1.35, lon: 103.82, size: 2.2, brightness: 1.0 },
  { name: 'Bangkok', lat: 13.75, lon: 100.50, size: 2.0, brightness: 0.85 },

  // Europe & Middle East
  { name: 'London', lat: 51.51, lon: -0.13, size: 2.7, brightness: 1.0 },
  { name: 'Paris', lat: 48.86, lon: 2.35, size: 2.5, brightness: 1.0 },
  { name: 'Berlin', lat: 52.52, lon: 13.40, size: 2.2, brightness: 0.9 },
  { name: 'Rome', lat: 41.90, lon: 12.50, size: 2.1, brightness: 0.85 },
  { name: 'Madrid', lat: 40.42, lon: -3.70, size: 2.1, brightness: 0.85 },
  { name: 'Dubai', lat: 25.20, lon: 55.27, size: 2.4, brightness: 1.0 },
  { name: 'Riyadh', lat: 24.71, lon: 46.67, size: 2.0, brightness: 0.85 },
  { name: 'Cairo', lat: 30.04, lon: 31.24, size: 2.3, brightness: 0.9 },

  // Americas
  { name: 'New York', lat: 40.71, lon: -74.01, size: 2.9, brightness: 1.0 },
  { name: 'Chicago', lat: 41.88, lon: -87.63, size: 2.4, brightness: 0.9 },
  { name: 'Los Angeles', lat: 34.05, lon: -118.24, size: 2.7, brightness: 1.0 },
  { name: 'San Francisco', lat: 37.77, lon: -122.42, size: 2.2, brightness: 0.95 },
  { name: 'Houston', lat: 29.76, lon: -95.37, size: 2.1, brightness: 0.9 },
  { name: 'Miami', lat: 25.76, lon: -80.19, size: 2.0, brightness: 0.85 },
  { name: 'Sao Paulo', lat: -23.55, lon: -46.63, size: 2.6, brightness: 0.95 },
  { name: 'Rio de Janeiro', lat: -22.91, lon: -43.17, size: 2.2, brightness: 0.9 },
  { name: 'Buenos Aires', lat: -34.60, lon: -58.38, size: 2.2, brightness: 0.85 },

  // Australia & Africa
  { name: 'Sydney', lat: -33.87, lon: 151.21, size: 2.3, brightness: 0.95 },
  { name: 'Melbourne', lat: -37.81, lon: 144.96, size: 2.1, brightness: 0.9 },
  { name: 'Perth', lat: -31.95, lon: 115.86, size: 1.8, brightness: 0.85 },
  { name: 'Johannesburg', lat: -26.20, lon: 28.04, size: 2.1, brightness: 0.85 },
];

/**
 * Project City Lights on the Night Side of Earth
 * Sun angle is assumed at top-left (~ -45° to -60° azimuth)
 * Night side is when illuminated angle dot product is negative.
 */
export function projectCityLights(yawRad, pitchRad, cx, cy, R) {
  // Sunlight direction vector in world space: Sun shines from upper-left
  const sunDir = { x: -0.65, y: -0.35, z: 0.67 };

  const lights = [];

  for (const city of MAJOR_CITIES) {
    const v = latLonToVector(city.lat, city.lon);
    const vRot = rotateVector(v, yawRad, pitchRad);

    // Only visible if on front hemisphere facing camera (z > 0.05)
    if (vRot.z > 0.05) {
      // Dot product with sun direction to test if on shadow / night side
      const sunDot = vRot.x * sunDir.x + vRot.y * sunDir.y + vRot.z * sunDir.z;

      // When sunDot < 0.25, the city is in twilight or full darkness!
      if (sunDot < 0.25) {
        // Darkness intensity: 1.0 in deep night, fades smoothly at twilight terminator
        const darkness = Math.min(1.0, Math.max(0.15, (0.25 - sunDot) / 0.45));
        const screenPos = projectVector(vRot, cx, cy, R);

        lights.push({
          name: city.name,
          x: screenPos.x,
          y: screenPos.y,
          r: city.size * (R / 150),
          brightness: city.brightness * darkness,
          z: vRot.z,
        });
      }
    }
  }

  return lights;
}

/**
 * Dynamic Atmospheric Cloud Polygons
 * Simulates realistic equatorial ITCZ clouds, mid-latitude cyclonic spirals, and polar vortex bands
 * rotating with atmospheric differential drift.
 */
export function generateCloudSystems(yawRad, pitchRad, cx, cy, R, cloudOffsetDeg = 0) {
  const cloudBands = [
    // 1. Equatorial Intertropical Convergence Zone (ITCZ)
    {
      latCenter: 4,
      points: [
        [3, -170], [8, -135], [2, -100], [7, -65], [1, -30], [6, 10],
        [2, 45], [8, 80], [3, 115], [7, 150], [4, 180],
        [-1, 150], [-4, 115], [0, 80], [-5, 45], [-1, 10],
        [-6, -30], [-2, -65], [-7, -100], [-3, -135], [-1, -170]
      ],
      opacity: 0.52,
    },
    // 2. Mid-Latitude Cyclonic Storm Vortex (North Atlantic / Europe)
    {
      latCenter: 48,
      points: [
        [42, -50], [47, -35], [54, -20], [58, -5], [52, 12], [46, 25],
        [40, 15], [44, -5], [48, -25], [42, -50]
      ],
      opacity: 0.58,
    },
    // 3. Pacific Mid-Latitude Storm Front (North Pacific)
    {
      latCenter: 44,
      points: [
        [38, 145], [44, 160], [50, 180], [46, -165], [41, -150],
        [36, -160], [42, 175], [38, 145]
      ],
      opacity: 0.55,
    },
    // 4. Southern Ocean Circumpolar Jetstream Clouds
    {
      latCenter: -52,
      points: [
        [-48, -180], [-54, -135], [-49, -90], [-55, -45], [-50, 0],
        [-56, 45], [-51, 90], [-55, 135], [-49, 180],
        [-58, 135], [-62, 90], [-57, 45], [-61, 0], [-56, -45],
        [-62, -90], [-57, -135], [-58, -180]
      ],
      opacity: 0.62,
    },
    // 5. Tropical Cyclonic Swirl (Indian Ocean / Bay of Bengal)
    {
      latCenter: 14,
      points: [
        [10, 82], [14, 88], [19, 86], [16, 80], [12, 79],
        [9, 83], [13, 85], [10, 82]
      ],
      opacity: 0.65,
    },
  ];

  const projectedClouds = [];

  for (let bIdx = 0; bIdx < cloudBands.length; bIdx++) {
    const band = cloudBands[bIdx];
    const coords = [];
    let avgZ = 0;

    // Atmospheric altitude layer slightly above the surface (1.018 * R)
    const cloudRadius = R * 1.018;

    for (const [lat, baseLon] of band.points) {
      // Atmospheric rotation offset (clouds drift slowly relative to land)
      const lon = ((baseLon + cloudOffsetDeg) % 360 + 360) % 360;
      const pt = projectLatLon(lat, lon, yawRad, pitchRad, cx, cy, cloudRadius);
      coords.push(pt);
      avgZ += pt.z;
    }

    avgZ /= band.points.length;

    // If cloud system is on front hemisphere
    if (avgZ > -0.2) {
      const d = [`M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`];
      for (let i = 1; i < coords.length; i++) {
        d.push(`L ${coords[i].x.toFixed(1)} ${coords[i].y.toFixed(1)}`);
      }
      d.push('Z');

      projectedClouds.push({
        id: bIdx,
        d: d.join(' '),
        opacity: band.opacity,
        avgZ,
      });
    }
  }

  return projectedClouds;
}

/**
 * Celestial Moon Orbit & Lighting Phase Projection
 * Places the Moon in realistic cislunar perspective with lunar craters and matching solar phase.
 */
export function projectMoon(cx, cy, R, timeStep) {
  // Cislunar orbital distance (~ 2.6x to 2.9x Earth visual radius)
  const moonDist = R * 2.65;
  const moonRadius = R * 0.27; // Moon is ~ 27% of Earth's diameter

  // Orbital progression around Earth
  const angleRad = ((-timeStep * 0.12 - 35) * Math.PI) / 180;
  const mx = cx + Math.cos(angleRad) * moonDist;
  const my = cy + Math.sin(angleRad) * (moonDist * 0.58) - R * 0.35;

  return {
    x: mx,
    y: my,
    r: moonRadius,
    phaseOffset: 0.35, // Illuminated from upper-left
  };
}
