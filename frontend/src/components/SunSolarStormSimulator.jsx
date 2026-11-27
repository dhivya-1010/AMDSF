import React, { useState } from 'react';
import {
  Sun,
  Zap,
  Flame,
  Radio,
  Activity,
  AlertTriangle,
  Info,
  X,
  Compass,
  Eye,
  Volume2
} from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  projectLatLon,
  generateParallelPath,
  generateMeridianPath
} from '../utils/globe3DMath';
import { playClick, playChirp, playRadarPing } from '../utils/spaceAudio';

// Realistic Heliophysics Active Regions (Heliographic Coordinates)
const SOLAR_ACTIVE_REGIONS = [
  {
    id: 'AR3664',
    name: 'Active Region NOAA 3664',
    type: 'Complex Beta-Gamma-Delta Sunspot Group',
    lat: -18,
    lon: 42,
    area_msh: 1650,
    magClass: 'β-γ-δ (Extreme Magnetic Shear)',
    flareProb: { C: 99, M: 85, X: 38 },
    historicalFlares: ['X5.8', 'X8.7', 'M9.4'],
    status: 'ACTIVE ERUPTIVE',
    temperature: '4,200 K (Umbra) / 1.8M K (Corona)',
    description:
      'Giant super-complex sunspot group spanning >15 Earth diameters. High magnetic shear along neutral line capable of generating super-synoptic CMEs and extreme EUV radio blackouts.',
  },
  {
    id: 'AR3668',
    name: 'Active Region NOAA 3668',
    type: 'Bipolar Active Region',
    lat: 15,
    lon: -25,
    area_msh: 580,
    magClass: 'β-γ (Moderate Complexity)',
    flareProb: { C: 80, M: 45, X: 12 },
    historicalFlares: ['M3.1', 'C8.5'],
    status: 'QUIET RECOVERY',
    temperature: '4,500 K (Umbra) / 1.5M K (Corona)',
    description:
      'Moderately stable bipolar group in the northern hemisphere. Displaying stable magnetic inversion line with routine C-class and occasional M-class flaring.',
  },
  {
    id: 'AR3672',
    name: 'Active Region NOAA 3672',
    type: 'Emerging Magnetic Flux Region',
    lat: -12,
    lon: -70,
    area_msh: 340,
    magClass: 'β (Simple Dipole)',
    flareProb: { C: 60, M: 20, X: 4 },
    historicalFlares: ['C4.2'],
    status: 'EMERGING',
    temperature: '4,700 K / 1.4M K (Corona)',
    description:
      'Newly emerging magnetic dipole rotating over the eastern solar limb with developing coronal loops.',
  },
  {
    id: 'CH-92',
    name: 'Coronal Hole CH-92',
    type: 'Unipolar Open Magnetic Field Zone',
    lat: 52,
    lon: 20,
    area_msh: 3200,
    magClass: 'Open Unipolar (+) Field',
    flareProb: { C: 5, M: 1, X: 0 },
    historicalFlares: [],
    status: 'HIGH-SPEED STREAM SOURCE',
    temperature: '900,000 K (Dark Depleted Corona)',
    description:
      'Large high-latitude coronal hole where magnetic field lines extend freely into interplanetary space, generating high-speed solar wind streams (650-750 km/s).',
  },
];

export default function SunSolarStormSimulator({
  simulationScenario = 'LIVE', // 'LIVE' | 'FLARE' | 'CME' | 'PROTON' | 'SAFE_MODE'
  weatherData = {},
}) {
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [showMagneticGrid, setShowMagneticGrid] = useState(true);
  const [showParkerSpirals, setShowParkerSpirals] = useState(true);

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
    initialYaw: 20,
    initialPitch: 10,
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.3,
    autoRotateSpeed: 0.09,
  });

  const cx = 450;
  const cy = 250;
  const baseRadius = 145;
  const R = baseRadius * zoom;

  // Parallels (Solar Heliographic Latitude)
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);
  const lat60N = generateParallelPath(60, yawRad, pitchRad, cx, cy, R);
  const lat60S = generateParallelPath(-60, yawRad, pitchRad, cx, cy, R);

  // Solar Meridians
  const meridianPaths = [0, 45, 90, 135, 180, 225, 270, 315].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Project Active Regions
  const projectedRegions = SOLAR_ACTIVE_REGIONS.map((ar) => {
    const pt = projectLatLon(ar.lat, ar.lon, yawRad, pitchRad, cx, cy, R);
    return {
      ...ar,
      screenX: pt.x,
      screenY: pt.y,
      visible: pt.z > 0.05,
      z: pt.z,
    };
  });

  // Check if scenario triggers visual solar eruption on AR3664
  const isFlareErupting = simulationScenario === 'FLARE';
  const isCMEActive = simulationScenario === 'CME';
  const isProtonStorm = simulationScenario === 'PROTON';

  // Target spot for flare eruption (AR3664)
  const eruptionTarget = projectedRegions.find((r) => r.id === 'AR3664');

  const handleSelectRegion = (region, e) => {
    if (e) e.stopPropagation();
    playClick();
    setSelectedRegion(region);
  };

  return (
    <div
      className="relative w-full h-[480px] sm:h-[530px] rounded-2xl bg-[#04060d] border border-amber-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-amber-950/20"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <svg
        viewBox="0 0 900 500"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Intense Solar Core & Limb Darkening Radial Gradient */}
          <radialGradient id="solarPhotosphere" cx="45%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="12%" stopColor="#fef08a" stopOpacity="1" />
            <stop offset="35%" stopColor="#f59e0b" stopOpacity="1" />
            <stop offset="70%" stopColor="#ea580c" stopOpacity="1" />
            <stop offset="88%" stopColor="#9a3412" stopOpacity="1" />
            <stop offset="97%" stopColor="#451a03" stopOpacity="1" />
            <stop offset="100%" stopColor="#1c0701" stopOpacity="1" />
          </radialGradient>

          {/* Fiery Solar Corona Aura */}
          <radialGradient id="solarCoronaGlow" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.85" />
            <stop offset="75%" stopColor="#f97316" stopOpacity="0.45" />
            <stop offset="90%" stopColor="#b45309" stopOpacity="0.18" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          {/* Intense Flare Flash Gradient */}
          <radialGradient id="flareFlashGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="25%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.75" />
            <stop offset="85%" stopColor="#ea580c" stopOpacity="0.3" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          {/* High-Energy Glow Filter */}
          <filter id="solarGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Intense Flare Glow */}
          <filter id="flareBloom" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur2" />
            <feMerge>
              <feMergeNode in="blur1" />
              <feMergeNode in="blur2" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Solar Sphere Clipping */}
          <clipPath id="solarSphereClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* 1. OUTER DEEP CORONA & STREAMERS */}
        <circle
          cx={cx}
          cy={cy}
          r={R * 1.55}
          fill="url(#solarCoronaGlow)"
          filter="url(#solarGlow)"
          opacity="0.8"
        />

        {/* Dynamic Coronal Rays (Subtle pulsating solar atmosphere) */}
        <g stroke="#f59e0b" strokeWidth="1.2" opacity="0.35">
          {[0, 25, 50, 75, 105, 130, 160, 185, 215, 240, 270, 295, 325, 350].map((deg, i) => {
            const rad = (deg * Math.PI) / 180 + yawRad * 0.2;
            const x1 = cx + Math.cos(rad) * R * 0.98;
            const y1 = cy + Math.sin(rad) * R * 0.98;
            const rayLen = R * (1.25 + 0.18 * Math.sin(deg + (isFlareErupting ? 4 : 1)));
            const x2 = cx + Math.cos(rad) * rayLen;
            const y2 = cy + Math.sin(rad) * rayLen;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeDasharray="4 6"
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* 2. PARKER SPIRAL SOLAR WIND STREAMS (Heading toward Earth / L1) */}
        {showParkerSpirals && (
          <g opacity="0.45" fill="none">
            {/* Archimedean Magnetic Spiral Arcs */}
            <path
              d={`M ${cx + R * 0.8} ${cy - R * 0.2} C ${cx + R * 1.4} ${cy - R * 0.3}, ${cx + R * 2.2} ${cy + R * 0.1}, 880 ${cy + 70}`}
              stroke="#f59e0b"
              strokeWidth={isCMEActive ? '2.5' : '1.2'}
              strokeDasharray={isCMEActive ? '8 4' : '4 4'}
              filter={isCMEActive ? 'url(#solarGlow)' : undefined}
            />
            <path
              d={`M ${cx + R * 0.7} ${cy + R * 0.3} C ${cx + R * 1.3} ${cy + R * 0.5}, ${cx + R * 2.0} ${cy + R * 0.9}, 880 ${cy + 180}`}
              stroke="#fbbf24"
              strokeWidth={isCMEActive ? '2' : '1'}
              strokeDasharray="5 5"
            />
            <path
              d={`M ${cx + R * 0.9} ${cy - R * 0.6} C ${cx + R * 1.5} ${cy - R * 0.9}, ${cx + R * 2.1} ${cy - R * 0.8}, 880 ${cy - 80}`}
              stroke="#d97706"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          </g>
        )}

        {/* 3. CORONAL PROMINENCE LOOPS (Extending off the Solar Limb) */}
        <g stroke="#f97316" fill="none" strokeWidth="2.2" opacity="0.75" filter="url(#solarGlow)">
          {/* Prominence Loop at Top Limb */}
          <path
            d={`M ${cx - R * 0.3} ${cy - R * 0.96} Q ${cx - R * 0.15} ${cy - R * 1.25} ${cx} ${cy - R * 0.98}`}
          />
          {/* Prominence Loop at Eastern Limb */}
          <path
            d={`M ${cx + R * 0.96} ${cy - R * 0.15} Q ${cx + R * 1.22} ${cy + R * 0.05} ${cx + R * 0.94} ${cy + R * 0.25}`}
          />
        </g>

        {/* 4. SOLID SOLAR PHOTOSPHERE DISC */}
        <circle
          cx={cx}
          cy={cy}
          r={R}
          fill="url(#solarPhotosphere)"
          stroke="#ea580c"
          strokeWidth="1.5"
        />

        {/* 5. SPHERICAL SURFACE DETAILS (CLIPPED) */}
        <g clipPath="url(#solarSphereClip)">
          {/* Turbulent Convective Granulation Cells */}
          <g opacity="0.18" fill="#451a03">
            {[
              [-15, 20, 8],
              [25, 70, 10],
              [-35, -40, 12],
              [10, -60, 9],
              [40, 120, 11],
              [-5, 140, 7],
              [-45, 80, 10],
              [50, -20, 13],
            ].map(([lat, lon, rad], idx) => {
              const pt = projectLatLon(lat, lon, yawRad, pitchRad, cx, cy, R);
              if (pt.z <= 0) return null;
              return (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  r={rad * zoom}
                  filter="url(#solarGlow)"
                />
              );
            })}
          </g>

          {/* Heliographic Latitude & Longitude Grid Lines */}
          {showMagneticGrid && (
            <g stroke="#fef08a" strokeWidth="0.6" opacity="0.25" fill="none">
              {latEquator && (
                <path
                  d={latEquator}
                  stroke="#fbbf24"
                  strokeWidth="1"
                  strokeDasharray="4 2"
                />
              )}
              {lat30N && <path d={lat30N} />}
              {lat30S && <path d={lat30S} />}
              {lat60N && <path d={lat60N} />}
              {lat60S && <path d={lat60S} />}
              {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
            </g>
          )}

          {/* Render Active Regions / Sunspots on the Solar Surface */}
          {projectedRegions.map((ar) => {
            if (!ar.visible) return null;
            const isHovered = selectedRegion?.id === ar.id;
            const isTargetErupting = isFlareErupting && ar.id === 'AR3664';

            return (
              <g
                key={ar.id}
                className="cursor-pointer transition-transform"
                onClick={(e) => handleSelectRegion(ar, e)}
              >
                {/* Magnetic Polarity Aura (Bright Flaring Plage) */}
                <circle
                  cx={ar.screenX}
                  cy={ar.screenY}
                  r={Math.max(8, (ar.area_msh / 100) * zoom)}
                  fill="#fef08a"
                  opacity={isTargetErupting ? 0.95 : 0.4}
                  filter="url(#solarGlow)"
                />

                {/* Sunspot Umbra (Dark Magnetic Core) */}
                <circle
                  cx={ar.screenX}
                  cy={ar.screenY}
                  r={Math.max(4, (ar.area_msh / 240) * zoom)}
                  fill="#1c0701"
                  stroke="#7c2d12"
                  strokeWidth="1.2"
                />

                {/* Satellite Corelets (Multi-spot Penumbral Complex) */}
                {ar.area_msh > 500 && (
                  <>
                    <circle
                      cx={ar.screenX + 5 * zoom}
                      cy={ar.screenY - 3 * zoom}
                      r={2.5 * zoom}
                      fill="#1c0701"
                    />
                    <circle
                      cx={ar.screenX - 4 * zoom}
                      cy={ar.screenY + 4 * zoom}
                      r={2.8 * zoom}
                      fill="#1c0701"
                    />
                  </>
                )}

                {/* Pulsating Target Reticle for Selected or Erupting Region */}
                {(isHovered || isTargetErupting) && (
                  <circle
                    cx={ar.screenX}
                    cy={ar.screenY}
                    r={Math.max(16, (ar.area_msh / 80) * zoom)}
                    fill="none"
                    stroke={isTargetErupting ? '#ffffff' : '#fbbf24'}
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    className="animate-spin"
                    style={{ transformOrigin: `${ar.screenX}px ${ar.screenY}px` }}
                  />
                )}

                {/* Active Region Label Tag */}
                <text
                  x={ar.screenX + 12 * zoom}
                  y={ar.screenY + 4 * zoom}
                  fill="#ffffff"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="bold"
                  filter="drop-shadow(0 1px 3px rgba(0,0,0,0.9))"
                >
                  {ar.id}
                </text>
              </g>
            );
          })}

          {/* DYNAMIC FLARE ERUPTION VISUAL (When X-Class Flare Triggered) */}
          {isFlareErupting && eruptionTarget?.visible && (
            <g filter="url(#flareBloom)">
              {/* Blinding White Flash Core */}
              <circle
                cx={eruptionTarget.screenX}
                cy={eruptionTarget.screenY}
                r={36 * zoom}
                fill="url(#flareFlashGrad)"
              />
              <circle
                cx={eruptionTarget.screenX}
                cy={eruptionTarget.screenY}
                r={12 * zoom}
                fill="#ffffff"
              />

              {/* Eruptive Cross Diffraction Spikes (EUV Telescope Lens Spike) */}
              <line
                x1={eruptionTarget.screenX - 70 * zoom}
                y1={eruptionTarget.screenY}
                x2={eruptionTarget.screenX + 70 * zoom}
                y2={eruptionTarget.screenY}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
              <line
                x1={eruptionTarget.screenX}
                y1={eruptionTarget.screenY - 70 * zoom}
                x2={eruptionTarget.screenX}
                y2={eruptionTarget.screenY + 70 * zoom}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* DYNAMIC CME PLASMA EXPANSION RING */}
          {isCMEActive && (
            <g>
              <ellipse
                cx={cx + R * 0.65}
                cy={cy}
                rx={R * 1.35}
                ry={R * 0.9}
                fill="none"
                stroke="#f97316"
                strokeWidth="3.5"
                strokeDasharray="12 6"
                filter="url(#flareBloom)"
                opacity="0.85"
              />
              <ellipse
                cx={cx + R * 0.85}
                cy={cy}
                rx={R * 1.65}
                ry={R * 1.15}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2"
                strokeDasharray="6 6"
                opacity="0.65"
              />
            </g>
          )}
        </g>

        {/* 6. TELEMETRY CALLOUT OVERLAYS */}
        {/* HELIOSPHERIC OBSERVATORY HUD */}
        <g transform="translate(30, 30)">
          <rect
            x="0"
            y="0"
            width="220"
            height="58"
            rx="8"
            fill="#030712"
            stroke="#f59e0b"
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="12"
            y="18"
            fill="#f59e0b"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            SOLAR DYNAMICS OBSERVATORY (SDO)
          </text>
          <text
            x="12"
            y="34"
            fill="#ffffff"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            AIA 193Å / 171Å Helioviewer
          </text>
          <text
            x="12"
            y="48"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            Solar Disc Rotation: Yaw {yaw.toFixed(0)}° • Tilt {pitch.toFixed(0)}°
          </text>
        </g>

        {/* INTERPLANETARY CORONA & WIND TELEMETRY */}
        <g transform="translate(650, 30)">
          <rect
            x="0"
            y="0"
            width="220"
            height="58"
            rx="8"
            fill="#030712"
            stroke={isCMEActive ? '#f43f5e' : '#38bdf8'}
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="12"
            y="18"
            fill={isCMEActive ? '#f43f5e' : '#38bdf8'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            {isCMEActive ? '⚠️ INTERPLANETARY CME SHOCK' : 'L1 SOLAR WIND INFLOW'}
          </text>
          <text
            x="12"
            y="34"
            fill="#ffffff"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            {isCMEActive ? 'v = 940 km/s (CME Peak)' : 'v = 473 km/s (Quiet Flow)'}
          </text>
          <text
            x="12"
            y="48"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            Parker Spiral Angle: ~45° at 1 AU
          </text>
        </g>
      </svg>

      {/* TOP INFORMATIVE STATUS BANNER */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#030712]/90 border border-amber-500/35 text-[11px] font-mono text-amber-300 backdrop-blur-md shadow-lg">
        <Sun className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '24s' }} />
        <span>CLICK ANY SUNSPOT REGION (AR) FOR HELIOPHYSICS TELEMETRY • DRAG TO ROTATE SUN</span>
      </div>

      {/* QUICK VIEW TOGGLE SWITCHES (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowMagneticGrid(!showMagneticGrid);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showMagneticGrid
              ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showMagneticGrid ? 'GRID: ON' : 'GRID: OFF'}
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowParkerSpirals(!showParkerSpirals);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showParkerSpirals
              ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showParkerSpirals ? 'PARKER SPIRALS: ON' : 'PARKER SPIRALS: OFF'}
        </button>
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

      {/* ACTIVE REGION INSPECTION MODAL DRAWER (Upon Clicked, Show Details) */}
      {selectedRegion && (
        <div
          className="absolute inset-y-0 right-0 w-full sm:w-96 bg-[#040817]/95 border-l border-amber-500/40 p-5 z-20 overflow-y-auto backdrop-blur-xl shadow-2xl font-mono space-y-4 animate-in slide-in-from-right duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                {selectedRegion.id} DOSSIER
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick();
                setSelectedRegion(null);
              }}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="text-xs text-amber-300 font-bold">{selectedRegion.name}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{selectedRegion.type}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Coordinates</span>
              <div className="text-white font-bold mt-0.5">
                {selectedRegion.lat}° Lat, {selectedRegion.lon}° Lon
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Magnetic Class</span>
              <div className="text-amber-300 font-bold mt-0.5">{selectedRegion.magClass}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Sunspot Area</span>
              <div className="text-white font-bold mt-0.5">{selectedRegion.area_msh} MSH</div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Corona Temp</span>
              <div className="text-orange-300 font-bold mt-0.5">{selectedRegion.temperature}</div>
            </div>
          </div>

          {/* Flare Probability Matrix */}
          <div className="p-3 rounded-lg bg-black/60 border border-amber-500/20 space-y-2">
            <div className="text-[11px] font-bold text-amber-300 uppercase flex items-center justify-between">
              <span>NOAA SWPC 24-Hour Flare Probability</span>
              <Zap className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded bg-amber-950/30 border border-amber-500/20">
                <div className="text-[10px] text-slate-400">C-Class</div>
                <div className="text-white font-bold mt-0.5">{selectedRegion.flareProb.C}%</div>
              </div>
              <div className="p-2 rounded bg-amber-950/40 border border-amber-500/30">
                <div className="text-[10px] text-amber-400">M-Class</div>
                <div className="text-amber-300 font-bold mt-0.5">{selectedRegion.flareProb.M}%</div>
              </div>
              <div className="p-2 rounded bg-rose-950/40 border border-rose-500/40">
                <div className="text-[10px] text-rose-400">X-Class</div>
                <div className="text-rose-300 font-bold mt-0.5">{selectedRegion.flareProb.X}%</div>
              </div>
            </div>
          </div>

          {/* Historical Notable Flares */}
          {selectedRegion.historicalFlares?.length > 0 && (
            <div className="space-y-1.5 text-xs">
              <span className="text-[10px] text-slate-400 uppercase">Recent Recorded Solar Flares</span>
              <div className="flex flex-wrap gap-1.5">
                {selectedRegion.historicalFlares.map((flr, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/40 text-rose-300 font-bold text-[10px]"
                  >
                    {flr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <p className="text-xs text-slate-300 leading-relaxed bg-black/40 p-3 rounded-lg border border-white/5">
            {selectedRegion.description}
          </p>
        </div>
      )}
    </div>
  );
}
