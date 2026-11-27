import React, { useState, useEffect } from 'react';
import { Satellite, ShieldAlert, Move, Compass, Zap } from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
  projectLatLon
} from '../utils/globe3DMath';

/**
 * HeroGlobe3D
 * Professional Space Mission Control 3D Earth Globe:
 * - Asymmetrical hero placement (vertically centered in 55% right column)
 * - Multi-layer oceanic depth gradients & electric cyan / violet atmospheric limb glow
 * - Continental geography with glowing coastlines and coordinate graticules
 * - Real-time orbital paths (SSO 97.6°, ISS 51.6°, Debris band) with moving satellites
 * - Glowing orbital markers with target callouts
 * - Click & drag in any direction with natural momentum, mouse wheel & pinch zoom, auto-rotation
 */
export default function HeroGlobe3D({ mission = {} }) {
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
    initialYaw: -65,
    initialPitch: 18,
    initialZoom: 1.0,
    minZoom: 0.7,
    maxZoom: 2.2,
    autoRotateSpeed: 0.07, // Subtle, graceful mission control rotation
  });

  const [activeMarker, setActiveMarker] = useState(null);
  const [timeStep, setTimeStep] = useState(0);

  // Smooth 60 FPS satellite progression
  useEffect(() => {
    let animId;
    const animate = () => {
      setTimeStep((t) => t + 1);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, []);

  const cx = 330;
  const cy = 250;
  const baseRadius = 148;
  const R = baseRadius * zoom;

  // 3D Continents & Grid
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);
  const lat60N = generateParallelPath(60, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 45, 90, 135, 180, 225, 270, 315].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // 1. Primary Mission Orbit: Sun-Synchronous Polar Ring (97.6° inclination, 550 km)
  const ssoRadius = R * 1.15;
  const ssoIncRad = (97.6 * Math.PI) / 180;
  const ssoAngleDeg = (timeStep * 0.7) % 360;
  const ssoURad = (ssoAngleDeg * Math.PI) / 180;
  const ssoLat = Math.asin(Math.sin(ssoIncRad) * Math.sin(ssoURad)) * (180 / Math.PI);
  const ssoLon = Math.atan2(Math.cos(ssoIncRad) * Math.sin(ssoURad), Math.cos(ssoURad)) * (180 / Math.PI);
  const ssoSatPos = projectLatLon(ssoLat, ssoLon, yawRad, pitchRad, cx, cy, ssoRadius);

  const ssoOrbitPoints = [];
  for (let u = 0; u <= 360; u += 6) {
    const uR = (u * Math.PI) / 180;
    const oLat = Math.asin(Math.sin(ssoIncRad) * Math.sin(uR)) * (180 / Math.PI);
    const oLon = Math.atan2(Math.cos(ssoIncRad) * Math.sin(uR), Math.cos(uR)) * (180 / Math.PI);
    ssoOrbitPoints.push(projectLatLon(oLat, oLon, yawRad, pitchRad, cx, cy, ssoRadius));
  }

  // 2. Secondary Orbit: ISS Inclination Ring (51.6° inclination, 420 km)
  const issRadius = R * 1.11;
  const issIncRad = (51.64 * Math.PI) / 180;
  const issAngleDeg = (timeStep * 0.85 + 120) % 360;
  const issURad = (issAngleDeg * Math.PI) / 180;
  const issLat = Math.asin(Math.sin(issIncRad) * Math.sin(issURad)) * (180 / Math.PI);
  const issLon = Math.atan2(Math.cos(issIncRad) * Math.sin(issURad), Math.cos(issURad)) * (180 / Math.PI) + 40;
  const issSatPos = projectLatLon(issLat, issLon, yawRad, pitchRad, cx, cy, issRadius);

  const issOrbitPoints = [];
  for (let u = 0; u <= 360; u += 6) {
    const uR = (u * Math.PI) / 180;
    const oLat = Math.asin(Math.sin(issIncRad) * Math.sin(uR)) * (180 / Math.PI);
    const oLon = Math.atan2(Math.cos(issIncRad) * Math.sin(uR), Math.cos(uR)) * (180 / Math.PI) + 40;
    issOrbitPoints.push(projectLatLon(oLat, oLon, yawRad, pitchRad, cx, cy, issRadius));
  }

  // 3. Monitored Debris Fragment Marker (Cosmos 1408 Fragment in crossing plane)
  const debRadius = R * 1.14;
  const debIncRad = (82.5 * Math.PI) / 180;
  const debAngleDeg = (timeStep * 0.65 + 230) % 360;
  const debURad = (debAngleDeg * Math.PI) / 180;
  const debLat = Math.asin(Math.sin(debIncRad) * Math.sin(debURad)) * (180 / Math.PI);
  const debLon = Math.atan2(Math.cos(debIncRad) * Math.sin(debURad), Math.cos(debURad)) * (180 / Math.PI) - 50;
  const debPos = projectLatLon(debLat, debLon, yawRad, pitchRad, cx, cy, debRadius);

  return (
    <div
      className="relative w-full h-[430px] sm:h-[480px] lg:h-[520px] rounded-2xl bg-gradient-to-b from-[#030713] via-[#02050e] to-[#010309] border border-cyan-500/25 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-cyan-950/20 group"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      {/* Background Starry Dust & Subtle Radial Violet Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] bg-gradient-to-tr from-cyan-500/10 via-blue-600/10 to-violet-600/10 rounded-full blur-3xl pointer-events-none" />

      <svg
        viewBox="0 0 660 500"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Deep Navy / Space Blue Oceanic Depth Gradient */}
          <radialGradient id="heroOceanGrad" cx="44%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.95" />
            <stop offset="30%" stopColor="#0f2b5c" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#081836" stopOpacity="0.98" />
            <stop offset="92%" stopColor="#040b1b" stopOpacity="1" />
            <stop offset="100%" stopColor="#01040a" stopOpacity="1" />
          </radialGradient>

          {/* Dual Cyan & Violet Atmospheric Limb Glow */}
          <radialGradient id="heroAtmoLimb" cx="50%" cy="50%" r="50%">
            <stop offset="78%" stopColor="transparent" />
            <stop offset="90%" stopColor="#38bdf8" stopOpacity="0.35" />
            <stop offset="96%" stopColor="#00f2fe" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.95" />
          </radialGradient>

          {/* Electric Glow Filter */}
          <filter id="heroBloom" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="heroEarthClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* 1. ATMOSPHERIC SHIELD LIMB AURA */}
        <circle cx={cx} cy={cy} r={R * 1.13} fill="url(#heroAtmoLimb)" filter="url(#heroBloom)" />

        {/* 2. SUBTLE SECONDARY ORBITAL PATH: ISS (51.6° Inclination) */}
        {issOrbitPoints.length > 2 && (
          <path
            d={issOrbitPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'}
            fill="none"
            stroke="#60a5fa"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.45"
          />
        )}

        {/* 3. PRIMARY ORBITAL PATH: AMDSF SSO POLAR RING (97.6° Inclination) */}
        {ssoOrbitPoints.length > 2 && (
          <path
            d={ssoOrbitPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'}
            fill="none"
            stroke="#00f2fe"
            strokeWidth="1.8"
            strokeDasharray="none"
            opacity="0.85"
            filter="url(#heroBloom)"
          />
        )}

        {/* 4. SOLID EARTH OCEAN SPHERE */}
        <circle
          cx={cx}
          cy={cy}
          r={R}
          fill="url(#heroOceanGrad)"
          stroke="#00f2fe"
          strokeWidth="1.2"
          opacity="0.98"
        />

        {/* 5. CONTINENTAL GEOGRAPHY & GRATICULES (CLIPPED TO GLOBE) */}
        <g clipPath="url(#heroEarthClip)">
          {/* Latitude Lines */}
          <g stroke="#38bdf8" strokeWidth="0.5" opacity="0.22" fill="none">
            {latEquator && <path d={latEquator} stroke="#00f2fe" strokeWidth="0.8" strokeDasharray="3 3" />}
            {lat30N && <path d={lat30N} />}
            {lat30S && <path d={lat30S} />}
            {lat60N && <path d={lat60N} />}
          </g>

          {/* Longitude Meridians */}
          <g stroke="#38bdf8" strokeWidth="0.4" opacity="0.18" fill="none">
            {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
          </g>

          {/* High-Contrast Continents with Luminous Green/Cyan Shorelines */}
          <g fill="#065f46" opacity="0.45" stroke="#10b981" strokeWidth="0.85">
            {continentPaths.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>

          {/* Day-Night Terminator Shadow */}
          <path
            d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.45 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
            fill="#010309"
            opacity="0.52"
          />
        </g>

        {/* 6. ANIMATED SATELLITE MARKER 1: AMDSF-SAT (Primary Mission) */}
        {ssoSatPos && (
          <g
            transform={`translate(${ssoSatPos.x}, ${ssoSatPos.y})`}
            className="cursor-pointer"
            onMouseEnter={() => setActiveMarker('AMDSF-SAT')}
            onMouseLeave={() => setActiveMarker(null)}
          >
            {/* Pulsing Target Ring */}
            <circle cx="0" cy="0" r="10" fill="none" stroke="#00f2fe" strokeWidth="1.4" opacity="0.8">
              <animate attributeName="r" values="4;14;4" dur="2.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0;0.9" dur="2.2s" repeatCount="indefinite" />
            </circle>
            {/* Core Satellite Dot */}
            <circle cx="0" cy="0" r="4" fill="#ffffff" stroke="#0369a1" strokeWidth="1.2" filter="url(#heroBloom)" />

            {/* Target Label Tag */}
            <text
              x="12"
              y="3"
              fill="#00f2fe"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="bold"
              filter="drop-shadow(0 1px 3px rgba(0,0,0,0.95))"
            >
              {mission?.mission_id || 'AMDSF-SAT'} [550km SSO]
            </text>
          </g>
        )}

        {/* 7. ANIMATED SATELLITE MARKER 2: ISS (ZARYA) */}
        {issSatPos && (
          <g
            transform={`translate(${issSatPos.x}, ${issSatPos.y})`}
            className="cursor-pointer"
            onMouseEnter={() => setActiveMarker('ISS')}
            onMouseLeave={() => setActiveMarker(null)}
          >
            <circle cx="0" cy="0" r="3.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />
            <text
              x="10"
              y="3"
              fill="#94a3b8"
              fontSize="8"
              fontFamily="JetBrains Mono, monospace"
              filter="drop-shadow(0 1px 3px rgba(0,0,0,0.95))"
            >
              ISS (ZARYA) [420km]
            </text>
          </g>
        )}

        {/* 8. MONITORED DEBRIS FRAGMENT MARKER */}
        {debPos && (
          <g
            transform={`translate(${debPos.x}, ${debPos.y})`}
            className="cursor-pointer"
            onMouseEnter={() => setActiveMarker('DEBRIS')}
            onMouseLeave={() => setActiveMarker(null)}
          >
            <circle cx="0" cy="0" r="3" fill="#f43f5e" filter="url(#heroBloom)" />
            <text
              x="8"
              y="3"
              fill="#f43f5e"
              fontSize="8"
              fontFamily="JetBrains Mono, monospace"
              filter="drop-shadow(0 1px 3px rgba(0,0,0,0.95))"
            >
              COSMOS-1408 DEB
            </text>
          </g>
        )}

        {/* 9. TOP TELEMETRY HUD CHIP */}
        <g transform="translate(20, 20)">
          <rect
            x="0"
            y="0"
            width="170"
            height="46"
            rx="6"
            fill="#030712"
            stroke="#00f2fe"
            strokeWidth="0.8"
            opacity="0.88"
          />
          <text
            x="10"
            y="16"
            fill="#00f2fe"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            SGP4 REAL-TIME EPHEMERIS
          </text>
          <text
            x="10"
            y="30"
            fill="#ffffff"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            v = 7.59 km/s • LEO Shell
          </text>
          <text
            x="10"
            y="41"
            fill="#94a3b8"
            fontSize="7"
            fontFamily="JetBrains Mono, monospace"
          >
            Tracking: 3 Active Objects
          </text>
        </g>
      </svg>

      {/* INTERACTIVE INSTRUCTION BANNER (Top Center) */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#030712]/90 border border-cyan-500/25 text-[10px] font-mono text-cyan-300 backdrop-blur-md shadow-lg">
        <Move className="w-3 h-3 text-cyan-400" />
        <span>CLICK & DRAG TO ROTATE 3D GLOBE • SCROLL TO ZOOM</span>
      </div>

      {/* TACTICAL HUD CONTROLS (Bottom Right) */}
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
