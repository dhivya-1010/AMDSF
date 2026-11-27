/**
 * globe3DMath.js
 * High-performance 3D spherical mathematics and world continental geometry
 * for tactical aerospace mission visualizations.
 */

// Convert Latitude / Longitude (degrees) to 3D Cartesian coordinates on unit sphere
export function latLonToVector(latDeg, lonDeg) {
  const phi = (latDeg * Math.PI) / 180;
  const lam = (lonDeg * Math.PI) / 180;
  return {
    x: Math.cos(phi) * Math.sin(lam),
    y: -Math.sin(phi),
    z: Math.cos(phi) * Math.cos(lam),
  };
}

// Rotate a 3D vector by yaw (rotation around Y axis) and pitch (tilt around X axis)
export function rotateVector(v, yawRad, pitchRad) {
  // 1. Yaw around Y axis
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const x1 = v.x * cosY + v.z * sinY;
  const y1 = v.y;
  const z1 = -v.x * sinY + v.z * cosY;

  // 2. Pitch around X axis
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const x2 = x1;
  const y2 = y1 * cosP - z1 * sinP;
  const z2 = y1 * sinP + z1 * cosP;

  return { x: x2, y: y2, z: z2 };
}

// Project a 3D vector to 2D screen coordinates
export function projectVector(vRot, cx, cy, radius) {
  return {
    x: cx + vRot.x * radius,
    y: cy + vRot.y * radius,
    z: vRot.z, // > 0 is front-facing, < 0 is occluded behind the horizon
  };
}

// Project a latitude/longitude point directly to 2D screen coordinates
export function projectLatLon(latDeg, lonDeg, yawRad, pitchRad, cx, cy, radius) {
  const v = latLonToVector(latDeg, lonDeg);
  const vRot = rotateVector(v, yawRad, pitchRad);
  return projectVector(vRot, cx, cy, radius);
}

// Generate SVG path for a circular parallel (latitude line)
export function generateParallelPath(latDeg, yawRad, pitchRad, cx, cy, radius, stepDeg = 5) {
  const points = [];
  for (let lon = 0; lon <= 360; lon += stepDeg) {
    points.push(projectLatLon(latDeg, lon, yawRad, pitchRad, cx, cy, radius));
  }

  return buildVisibleSegments(points);
}

// Generate SVG path for a meridian (longitude line)
export function generateMeridianPath(lonDeg, yawRad, pitchRad, cx, cy, radius, stepDeg = 5) {
  const points = [];
  for (let lat = -85; lat <= 85; lat += stepDeg) {
    points.push(projectLatLon(lat, lonDeg, yawRad, pitchRad, cx, cy, radius));
  }

  return buildVisibleSegments(points);
}

// Build SVG path string from consecutive visible points (z > -0.05)
function buildVisibleSegments(points) {
  const segments = [];
  let currentSegment = [];

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.z > -0.05) {
      currentSegment.push(pt);
    } else {
      if (currentSegment.length > 1) {
        segments.push(currentSegment);
      }
      currentSegment = [];
    }
  }

  if (currentSegment.length > 1) {
    segments.push(currentSegment);
  }

  if (segments.length === 0) return '';

  return segments
    .map((seg) => {
      const d = [`M ${seg[0].x.toFixed(1)} ${seg[0].y.toFixed(1)}`];
      for (let j = 1; j < seg.length; j++) {
        d.push(`L ${seg[j].x.toFixed(1)} ${seg[j].y.toFixed(1)}`);
      }
      return d.join(' ');
    })
    .join(' ');
}

// Curated authentic continental polygons (latitude, longitude)
export const CONTINENTS = [
  // Indian Subcontinent & South Asia
  {
    name: 'India',
    coords: [
      [8.0, 77.5], [10.5, 76.0], [13.0, 74.8], [15.5, 73.8], [19.0, 72.8],
      [22.5, 69.5], [24.0, 68.8], [24.5, 71.0], [27.0, 71.5], [30.5, 73.0],
      [33.0, 75.0], [34.5, 77.0], [32.0, 79.0], [28.5, 84.0], [27.5, 88.5],
      [27.0, 92.5], [26.0, 95.0], [24.0, 93.5], [22.0, 91.8], [21.5, 87.0],
      [19.8, 85.8], [17.7, 83.3], [15.8, 80.3], [13.1, 80.3], [10.0, 79.8],
      [8.0, 77.5]
    ]
  },
  // Africa
  {
    name: 'Africa',
    coords: [
      [37.0, 10.0], [35.5, -5.5], [32.0, -9.5], [28.0, -13.0], [21.0, -17.0],
      [15.0, -17.5], [11.0, -15.0], [6.0, -10.0], [4.5, -2.0], [4.0, 6.0],
      [4.5, 9.0], [1.0, 9.5], [-5.0, 12.0], [-10.0, 13.5], [-17.0, 11.8],
      [-23.0, 14.5], [-29.0, 16.8], [-34.5, 18.5], [-34.8, 20.0], [-33.5, 27.0],
      [-28.0, 32.5], [-24.0, 35.0], [-17.0, 39.0], [-10.5, 40.5], [-4.0, 39.5],
      [2.0, 45.5], [10.5, 51.0], [12.0, 44.0], [15.5, 41.5], [22.0, 37.0],
      [30.0, 32.5], [31.5, 25.5], [32.5, 14.0], [37.0, 10.0]
    ]
  },
  // Madagascar
  {
    name: 'Madagascar',
    coords: [
      [-12.0, 49.3], [-15.5, 50.5], [-21.0, 48.5], [-25.5, 47.0], [-25.0, 44.5],
      [-20.0, 44.0], [-15.5, 46.5], [-12.0, 49.3]
    ]
  },
  // Eurasia (Europe + Middle East + Northern/Central/Eastern Asia)
  {
    name: 'Eurasia',
    coords: [
      [36.0, -5.5], [43.5, -9.0], [48.0, -4.5], [51.0, 1.5], [54.0, 8.5],
      [58.0, 5.0], [64.0, 10.0], [71.0, 28.0], [69.0, 58.0], [73.0, 80.0],
      [76.0, 110.0], [72.0, 140.0], [66.0, 170.0], [60.0, 163.0], [52.0, 142.0],
      [43.0, 132.0], [38.0, 126.0], [37.0, 120.0], [32.0, 121.5], [23.5, 117.0],
      [21.5, 108.5], [16.0, 108.0], [10.0, 104.0], [1.5, 104.0], [7.0, 99.5],
      [15.0, 100.5], [21.0, 97.0], [25.0, 62.0], [24.0, 57.0], [15.0, 53.0],
      [13.0, 45.0], [27.0, 35.0], [31.0, 34.0], [36.0, 27.0], [40.0, 26.0],
      [41.5, 14.0], [37.0, 15.0], [38.0, 0.0], [36.0, -5.5]
    ]
  },
  // British Isles & Scandinavia
  {
    name: 'Great Britain',
    coords: [
      [50.0, -5.0], [51.5, 1.5], [55.5, -1.5], [58.5, -3.0], [56.0, -5.5],
      [53.0, -4.5], [50.0, -5.0]
    ]
  },
  // Japan
  {
    name: 'Japan',
    coords: [
      [31.0, 130.5], [33.5, 133.5], [35.5, 140.0], [40.0, 142.0], [45.5, 142.0],
      [43.0, 145.5], [41.0, 140.0], [36.0, 136.0], [34.0, 131.0], [31.0, 130.5]
    ]
  },
  // Southeast Asian Archipelago
  {
    name: 'Indonesia/Malaysia',
    coords: [
      [5.5, 95.5], [3.0, 98.0], [-1.0, 104.0], [-5.5, 106.0], [-8.0, 114.0],
      [-8.5, 120.0], [-8.5, 126.0], [-4.0, 120.0], [1.0, 125.0], [4.5, 118.0],
      [6.0, 116.0], [1.0, 109.0], [5.5, 95.5]
    ]
  },
  // Australia
  {
    name: 'Australia',
    coords: [
      [-12.0, 136.0], [-11.0, 142.5], [-16.0, 145.5], [-23.5, 151.0], [-28.5, 153.5],
      [-37.5, 150.0], [-39.0, 146.0], [-38.0, 141.0], [-35.0, 136.0], [-32.0, 129.0],
      [-34.0, 119.0], [-32.0, 115.5], [-26.0, 113.0], [-20.5, 115.0], [-15.0, 124.0],
      [-14.0, 129.0], [-12.0, 136.0]
    ]
  },
  // New Zealand
  {
    name: 'New Zealand',
    coords: [
      [-35.0, 173.0], [-37.5, 178.0], [-41.5, 175.0], [-46.5, 169.0], [-46.0, 166.5],
      [-42.0, 171.0], [-38.5, 174.5], [-35.0, 173.0]
    ]
  },
  // North America
  {
    name: 'North America',
    coords: [
      [71.0, -157.0], [70.0, -135.0], [60.0, -85.0], [55.0, -56.0], [45.0, -66.0],
      [35.0, -75.5], [26.0, -80.0], [29.0, -89.0], [26.0, -97.0], [19.0, -96.0],
      [15.0, -92.0], [9.0, -79.0], [14.0, -87.0], [19.0, -104.0], [26.0, -110.0],
      [32.0, -117.0], [40.0, -124.0], [50.0, -127.0], [58.0, -137.0], [60.0, -145.0],
      [65.0, -168.0], [71.0, -157.0]
    ]
  },
  // South America
  {
    name: 'South America',
    coords: [
      [11.5, -73.0], [10.5, -62.0], [7.0, -58.0], [2.0, -50.0], [-5.0, -35.0],
      [-13.0, -38.5], [-22.5, -42.0], [-32.0, -52.0], [-38.0, -57.5], [-53.0, -68.0],
      [-55.0, -66.5], [-45.0, -75.0], [-35.0, -72.0], [-18.0, -71.0], [-5.0, -81.0],
      [1.0, -79.5], [7.5, -78.0], [11.5, -73.0]
    ]
  },
  // Antarctica
  {
    name: 'Antarctica',
    coords: [
      [-64.0, -60.0], [-68.0, -10.0], [-70.0, 40.0], [-66.0, 90.0], [-66.0, 140.0],
      [-72.0, 170.0], [-78.0, -170.0], [-74.0, -120.0], [-72.0, -80.0], [-64.0, -60.0]
    ]
  }
];

// Project all continental polygons for given yaw and pitch
export function generateContinentPaths(yawRad, pitchRad, cx, cy, radius) {
  const paths = [];

  for (const continent of CONTINENTS) {
    const projectedCoords = [];
    let avgZ = 0;

    for (const [lat, lon] of continent.coords) {
      const pt = projectLatLon(lat, lon, yawRad, pitchRad, cx, cy, radius);
      projectedCoords.push(pt);
      avgZ += pt.z;
    }

    avgZ /= continent.coords.length;

    // If continent is mostly facing front
    if (avgZ > -0.35) {
      // Build polygon path
      const d = [`M ${projectedCoords[0].x.toFixed(1)} ${projectedCoords[0].y.toFixed(1)}`];
      for (let i = 1; i < projectedCoords.length; i++) {
        d.push(`L ${projectedCoords[i].x.toFixed(1)} ${projectedCoords[i].y.toFixed(1)}`);
      }
      d.push('Z');

      paths.push({
        name: continent.name,
        d: d.join(' '),
        avgZ,
      });
    }
  }

  return paths;
}
