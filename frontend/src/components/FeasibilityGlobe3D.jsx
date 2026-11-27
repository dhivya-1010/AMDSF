import React, { useState, useEffect } from 'react';
import { Rocket, Gauge, Move, Target, Zap } from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
  projectLatLon
} from '../utils/globe3DMath';

/**
 * FeasibilityGlobe3D
 * Interactive 3D Earth Globe for Propulsion & Launch Staging Dynamics:
 * - Launch site location marker & ascending orbital trajectory
 * - Orbital insertion velocity vector (v = 7.59 km/s)
 * - Apogee / Perigee orbital injection ellipse
 * - Drag in any direction to rotate with momentum, mouse wheel zoom, and auto-rotation
 */
export default function FeasibilityGlobe3D({ mission = {}, feasibility = {} }) {
  const {
    yaw,
    pitch,
    zoom,
    yawRad,
    pitchRad,
    isDragging,
    autoRotate,
    toggleAutoRotate,
    resetView,
    zoomIn,
    zoomOut,
    handlers,
  } = useInteractiveGlobe({
    initialYaw: -75,
    initialPitch: 18,
    initialZoom: 1.0,
    minZoom: 0.7,
    maxZoom: 2.3,
    autoRotateSpeed: 0.08,
  });

  const [timeStep, setTimeStep] = useState(0);

  useEffect(() => {
    let frame;
    const animate = () => {
      setTimeStep((t) => t + 1);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const cx = 330;
  const cy = 250;
  const baseRadius = 145;
  const R = baseRadius * zoom;

  // 3D Continents & Grid
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 60, 120, 180, 240, 300].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Launch Site Coordinates (e.g. SDSC SHAR Sriharikota: 13.72° N, 80.23° E)
  const launchLat = 13.72;
  const launchLon = 80.23;
  const launchProj = projectLatLon(launchLat, launchLon, yawRad, pitchRad, cx, cy, R);

  // Staging Orbit Ellipse (550 km SSO)
  const orbAlt = mission?.orbit?.altitude_km || 550;
  const orbInc = mission?.orbit?.inclination_deg || 97.6;
  const orbRadius = R * (1 + orbAlt / 4000);
  const orbIncRad = (orbInc * Math.PI) / 180;

  const orbitPoints = [];
  for (let u = 0; u <= 360; u += 6) {
    const uR = (u * Math.PI) / 180;
    const oLat = Math.asin(Math.sin(orbIncRad) * Math.sin(uR)) * (180 / Math.PI);
    const oLon = Math.atan2(Math.cos(orbIncRad) * Math.sin(uR), Math.cos(uR)) * (180 / Math.PI) + 80;
    orbitPoints.push(projectLatLon(oLat, oLon, yawRad, pitchRad, cx, cy, orbRadius));
  }

  // Animated ascending booster marker
  const satAngleDeg = (timeStep * 0.75) % 360;
  const satURad = (satAngleDeg * Math.PI) / 180;
  const satLat = Math.asin(Math.sin(orbIncRad) * Math.sin(satURad)) * (180 / Math.PI);
  const satLon = Math.atan2(Math.cos(orbIncRad) * Math.sin(satURad), Math.cos(satURad)) * (180 / Math.PI) + 80;
  const boosterPos = projectLatLon(satLat, satLon, yawRad, pitchRad, cx, cy, orbRadius);

  return (
    <div
      className="relative w-full h-[430px] sm:h-[480px] lg:h-[520px] rounded-2xl bg-gradient-to-b from-[#030713] via-[#02050e] to-[#010309] border border-purple-500/25 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-purple-950/20"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] bg-gradient-to-tr from-purple-500/10 via-indigo-600/10 to-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <svg
        viewBox="0 0 660 500"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="feasOceanGrad" cx="44%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#0f172a" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#090d16" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#02040a" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="feasAtmoLimb" cx="50%" cy="50%" r="50%">
            <stop offset="80%" stopColor="transparent" />
            <stop offset="92%" stopColor="#818cf8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#c084fc" stopOpacity="0.9" />
          </radialGradient>

          <filter id="feasGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="feasEarthClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* 1. ATMOSPHERIC LIMB */}
        <circle cx={cx} cy={cy} r={R * 1.13} fill="url(#feasAtmoLimb)" filter="url(#feasGlow)" />

        {/* 2. STAGING ORBITAL INSERTION PATH */}
        {orbitPoints.length > 2 && (
          <path
            d={orbitPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'}
            fill="none"
            stroke="#a855f7"
            strokeWidth="1.8"
            strokeDasharray="6 3"
            opacity="0.85"
            filter="url(#feasGlow)"
          />
        )}

        {/* 3. SOLID EARTH SPHERE */}
        <circle
          cx={cx}
          cy={cy}
          r={R}
          fill="url(#feasOceanGrad)"
          stroke="#a855f7"
          strokeWidth="1.2"
        />

        {/* 4. CONTINENTS & GRID (CLIPPED) */}
        <g clipPath="url(#feasEarthClip)">
          <g stroke="#818cf8" strokeWidth="0.5" opacity="0.2" fill="none">
            {latEquator && <path d={latEquator} />}
            {lat30N && <path d={lat30N} />}
            {lat30S && <path d={lat30S} />}
            {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
          </g>

          <g fill="#312e81" opacity="0.45" stroke="#6366f1" strokeWidth="0.8">
            {continentPaths.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>

          {/* Launch Site Pad Marker */}
          {launchProj.z > -0.05 && (
            <g transform={`translate(${launchProj.x}, ${launchProj.y})`}>
              <circle r="8" fill="none" stroke="#f43f5e" strokeWidth="1.4" className="animate-ping" />
              <circle r="3.5" fill="#f43f5e" />
              <text x="7" y="3" fill="#f43f5e" fontSize="8" fontFamily="JetBrains Mono" fontWeight="bold">
                SDSC SHAR [Launch Pad]
              </text>
            </g>
          )}

          {/* Day-Night Terminator Line */}
          <path
            d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.45 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
            fill="#010309"
            opacity="0.52"
          />
        </g>

        {/* 5. ACTIVE STAGING BOOSTER MARKER */}
        {boosterPos && (
          <g transform={`translate(${boosterPos.x}, ${boosterPos.y})`}>
            {/* Booster Flame */}
            <ellipse cx="-8" cy="0" rx="6" ry="2.5" fill="#f59e0b" filter="url(#feasGlow)" />
            <circle cx="0" cy="0" r="10" fill="none" stroke="#a855f7" strokeWidth="1.2" strokeDasharray="3 2" className="animate-spin" />
            <circle cx="0" cy="0" r="4" fill="#ffffff" stroke="#581c87" strokeWidth="1" />
            <text x="12" y="3" fill="#ffffff" fontSize="9" fontFamily="JetBrains Mono" fontWeight="bold" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.9))">
              {feasibility?.launch_vehicle || 'PSLV'} [v=7.59 km/s]
            </text>
          </g>
        )}

        {/* 6. TELEMETRY CALLOUT */}
        <g transform="translate(20, 20)">
          <rect x="0" y="0" width="180" height="46" rx="6" fill="#030712" stroke="#a855f7" strokeWidth="0.8" opacity="0.88" />
          <text x="10" y="16" fill="#a855f7" fontSize="8" fontFamily="JetBrains Mono" fontWeight="bold">
            ORBITAL STAGING VELOCITY
          </text>
          <text x="10" y="30" fill="#ffffff" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
            Δv Budget: 9,320 m/s
          </text>
          <text x="10" y="41" fill="#94a3b8" fontSize="7" fontFamily="JetBrains Mono">
            Launch Site: SDSC_SHAR (Sriharikota)
          </text>
        </g>
      </svg>

      {/* TACTICAL HUD CONTROLS */}
      <GlobeInteractiveControls
        zoom={zoom}
        yaw={yaw}
        pitch={pitch}
        autoRotate={autoRotate}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetView={resetView}
        onToggleAutoRotate={toggleAutoRotate}
        isDragging={isDragging}
      />
    </div>
  );
}
