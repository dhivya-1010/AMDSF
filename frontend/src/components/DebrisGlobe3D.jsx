import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Move,
  Flame,
  Zap,
  Layers,
  Satellite,
  Target,
  Crosshair,
  Compass,
  X
} from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
  projectLatLon
} from '../utils/globe3DMath';
import { playClick } from '../utils/spaceAudio';

/**
 * DebrisGlobe3D
 * Tactical 3D Orbital Debris & Space Situational Awareness (SSA) Engine:
 * - 3D Earth Globe with realistic atmosphere, continents, and coordinate grids
 * - Active Mission Satellite Orbit with real-time animated spacecraft
 * - Intersecting Debris Orbital Shells with dynamic conjunction interceptor
 * - Collision Avoidance Maneuver (CAM) trajectory deflection visualization
 * - Kessler Cascade fragmentation cloud simulation
 * - Clickable 3D debris objects with target acquisition HUD
 * - Full 3D mouse/touch drag, inertia, zoom, and auto-rotation
 */
export default function DebrisGlobe3D({
  debris = {},
  mission = {},
  simulationScenario = 'LIVE', // 'LIVE' | 'CONJUNCTION' | 'CAM_BURN' | 'KESSLER' | 'B_PLANE'
  onSelectObject = null,
}) {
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
    initialYaw: -40,
    initialPitch: 20,
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.4,
    autoRotateSpeed: 0.08,
  });

  const [hoveredObject, setHoveredObject] = useState(null);
  const [selectedDebris, setSelectedDebris] = useState(null);
  const [showDebrisSwarm, setShowDebrisSwarm] = useState(true);
  const [showConjunctionSphere, setShowConjunctionSphere] = useState(true);

  const cx = 450;
  const cy = 250;
  const baseRadius = 140;
  const R = baseRadius * zoom;

  const details = debris?.details || {};
  const encounters = details.encounters || [];
  const closestScreened = details.closest_screened_objects || [];
  const objects = encounters.length > 0 ? encounters : closestScreened;

  const orbit = mission?.orbit || {};
  const altKm = orbit.altitude_km || 550;
  const incDeg = orbit.inclination_deg || 97.6;

  // 3D Continents & Grid
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 60, 120, 180, 240, 300].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Satellite orbital radius (scaled for display visibility)
  // If CAM burn executed, orbit expands outwards (+18 km visual scale)
  const isCamBurn = simulationScenario === 'CAM_BURN';
  const isConjunction = simulationScenario === 'CONJUNCTION';
  const isKessler = simulationScenario === 'KESSLER';

  const orbitAltitudeScale = isCamBurn ? (altKm + 45) : altKm;
  const satRadius = R * (1 + orbitAltitudeScale / 3800);

  // Time-driven true anomaly angle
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

  // Compute satellite position along its orbit
  const satAngleDeg = (timeStep * 0.75) % 360;
  const satIncRad = (incDeg * Math.PI) / 180;
  const satURad = (satAngleDeg * Math.PI) / 180;
  const satLat = Math.asin(Math.sin(satIncRad) * Math.sin(satURad)) * (180 / Math.PI);
  const satLon = Math.atan2(Math.cos(satIncRad) * Math.sin(satURad), Math.cos(satURad)) * (180 / Math.PI);
  const satPos = projectLatLon(satLat, satLon, yawRad, pitchRad, cx, cy, satRadius);

  // Generate satellite orbit ring path
  const satOrbitPoints = [];
  for (let u = 0; u <= 360; u += 6) {
    const uR = (u * Math.PI) / 180;
    const oLat = Math.asin(Math.sin(satIncRad) * Math.sin(uR)) * (180 / Math.PI);
    const oLon = Math.atan2(Math.cos(satIncRad) * Math.sin(uR), Math.cos(uR)) * (180 / Math.PI);
    satOrbitPoints.push(projectLatLon(oLat, oLon, yawRad, pitchRad, cx, cy, satRadius));
  }

  // Intercepting Conjunction Debris Track (e.g. COSMOS 1408 DEB)
  const debIncRad = (82.5 * Math.PI) / 180;
  // During CONJUNCTION scenario, debris closes in directly near satellite
  const debAngleDeg = isConjunction
    ? (satAngleDeg + 180 - ((timeStep * 0.72) % 360)) % 360
    : (timeStep * 0.85 + 45) % 360;
  const debURad = (debAngleDeg * Math.PI) / 180;
  const debLat = Math.asin(Math.sin(debIncRad) * Math.sin(debURad)) * (180 / Math.PI);
  const debLon = Math.atan2(Math.cos(debIncRad) * Math.sin(debURad), Math.cos(debURad)) * (180 / Math.PI) + 70;
  const debRadius = R * (1 + (isCamBurn ? 520 : 548) / 3800);
  const criticalDebPos = projectLatLon(debLat, debLon, yawRad, pitchRad, cx, cy, debRadius);

  // Generate intercepting debris orbit ring path
  const debOrbitPoints = [];
  for (let u = 0; u <= 360; u += 6) {
    const uR = (u * Math.PI) / 180;
    const dLat = Math.asin(Math.sin(debIncRad) * Math.sin(uR)) * (180 / Math.PI);
    const dLon = Math.atan2(Math.cos(debIncRad) * Math.sin(uR), Math.cos(uR)) * (180 / Math.PI) + 70;
    debOrbitPoints.push(projectLatLon(dLat, dLon, yawRad, pitchRad, cx, cy, debRadius));
  }

  // Realistic Swarm of Cataloged Debris Objects in 3D Space
  const swarmCount = isKessler ? 96 : 38;
  const debrisSwarm = [];
  for (let i = 0; i < swarmCount; i++) {
    const baseInc = 50 + ((i * 17) % 55);
    const baseAlt = 420 + ((i * 31) % 480);
    const rSwarm = R * (1 + baseAlt / 3800);
    const curAngle = (timeStep * (0.4 + (i % 5) * 0.1) + i * 27) % 360;
    const curIncRad = (baseInc * Math.PI) / 180;
    const curURad = (curAngle * Math.PI) / 180;
    const pLat = Math.asin(Math.sin(curIncRad) * Math.sin(curURad)) * (180 / Math.PI);
    const pLon = Math.atan2(Math.cos(curIncRad) * Math.sin(curURad), Math.cos(curURad)) * (180 / Math.PI) + i * 23;
    const pt = projectLatLon(pLat, pLon, yawRad, pitchRad, cx, cy, rSwarm);

    // Associated catalog name
    const sampleObj = objects[i % objects.length] || {
      name: `DEB-FRAGMENT-${10400 + i}`,
      catalog_identifier: `${32000 + i}`,
      minimum_separation_km: (1.2 + (i % 18) * 2.8).toFixed(1),
      relative_velocity_kms: (7.4 + (i % 7) * 0.9).toFixed(1),
    };

    debrisSwarm.push({
      ...sampleObj,
      x: pt.x,
      y: pt.y,
      z: pt.z,
      alt: baseAlt,
      inc: baseInc,
      visible: pt.z > -0.05,
      isBehind: pt.z < 0 && Math.hypot(pt.x - cx, pt.y - cy) < R * 0.95,
      isWarning: sampleObj.minimum_separation_km < 15,
      isCritical: sampleObj.minimum_separation_km < 5,
    });
  }

  const handleSelectObject = (obj) => {
    playClick();
    setSelectedDebris(obj);
    if (onSelectObject) onSelectObject(obj);
  };

  return (
    <div
      className="relative w-full h-[480px] sm:h-[540px] rounded-2xl bg-[#030612] border border-rose-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-rose-950/20"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <svg
        viewBox="0 0 900 500"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="debEarthGlow" cx="42%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#1e293b" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#0f172a" stopOpacity="0.9" />
            <stop offset="85%" stopColor="#090d16" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#030712" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="debAtmoLimb" cx="50%" cy="50%" r="50%">
            <stop offset="82%" stopColor="transparent" />
            <stop offset="94%" stopColor="#f43f5e" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.85" />
          </radialGradient>

          <filter id="debGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="radarBloom" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="debEarthClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* 1. ATMOSPHERIC LIMB AURA */}
        <circle cx={cx} cy={cy} r={R * 1.12} fill="url(#debAtmoLimb)" filter="url(#debGlow)" />

        {/* 2. SOLID EARTH SPHERE */}
        <circle cx={cx} cy={cy} r={R} fill="url(#debEarthGlow)" stroke="#f43f5e" strokeWidth="1.2" />

        {/* 3. CONTINENTS & GRID (CLIPPED) */}
        <g clipPath="url(#debEarthClip)">
          {/* Latitude & Longitude Grid */}
          <g stroke="#f43f5e" strokeWidth="0.5" opacity="0.22" fill="none">
            {latEquator && <path d={latEquator} stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="4 2" />}
            {lat30N && <path d={lat30N} />}
            {lat30S && <path d={lat30S} />}
            {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
          </g>

          {/* Continents */}
          <g fill="#334155" opacity="0.45" stroke="#64748b" strokeWidth="0.8">
            {continentPaths.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>

          {/* Day-Night Terminator Line */}
          <path
            d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.45 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
            fill="#030712"
            opacity="0.5"
          />
        </g>

        {/* 4. MISSION SATELLITE ORBIT RING */}
        {satOrbitPoints.length > 2 && (
          <path
            d={satOrbitPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'}
            fill="none"
            stroke={isCamBurn ? '#10b981' : '#00f2fe'}
            strokeWidth={isCamBurn ? '2.4' : '1.8'}
            strokeDasharray={isCamBurn ? '6 3' : 'none'}
            opacity="0.85"
            filter="url(#debGlow)"
          />
        )}

        {/* 5. INTERSECTING DEBRIS ORBIT RING (Red Interceptor) */}
        {debOrbitPoints.length > 2 && (
          <path
            d={debOrbitPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'}
            fill="none"
            stroke="#f43f5e"
            strokeWidth="1.6"
            strokeDasharray="4 3"
            opacity={isConjunction ? '0.95' : '0.55'}
            filter={isConjunction ? 'url(#debGlow)' : undefined}
          />
        )}

        {/* 6. CONJUNCTION SCREENING SPHERE / MISS DISTANCE CORRIDOR */}
        {showConjunctionSphere && satPos && (
          <g>
            <circle
              cx={satPos.x}
              cy={satPos.y}
              r={24 * zoom}
              fill="none"
              stroke={isConjunction ? '#f43f5e' : '#00f2fe'}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.6"
            />
            {isConjunction && criticalDebPos && (
              <line
                x1={satPos.x}
                y1={satPos.y}
                x2={criticalDebPos.x}
                y2={criticalDebPos.y}
                stroke="#f43f5e"
                strokeWidth="1.5"
                strokeDasharray="2 2"
                className="animate-pulse"
              />
            )}
          </g>
        )}

        {/* 7. REALISTIC DEBRIS SWARM PARTICLES (In 3D Orbital Shell) */}
        {showDebrisSwarm &&
          debrisSwarm.map((deb, i) => {
            if (deb.isBehind) return null;
            const color = deb.isCritical ? '#f43f5e' : deb.isWarning ? '#f59e0b' : '#94a3b8';
            const size = deb.isCritical ? 4.5 : 2.5;

            return (
              <g
                key={i}
                transform={`translate(${deb.x}, ${deb.y})`}
                className="cursor-pointer"
                onClick={() => handleSelectObject(deb)}
                onMouseEnter={() => setHoveredObject(deb)}
                onMouseLeave={() => setHoveredObject(null)}
              >
                {deb.isCritical && (
                  <circle cx="0" cy="0" r="10" fill="none" stroke="#f43f5e" strokeWidth="1" opacity="0.8">
                    <animate attributeName="r" values="4;14;4" dur="1.6s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.9;0;0.9" dur="1.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle cx="0" cy="0" r={size} fill={color} filter="url(#debGlow)" />
              </g>
            );
          })}

        {/* 8. CRITICAL CONJUNCTION OBJECT MARKER (COSMOS 1408 FRAGMENT) */}
        {criticalDebPos && (
          <g
            transform={`translate(${criticalDebPos.x}, ${criticalDebPos.y})`}
            className="cursor-pointer"
            onClick={() =>
              handleSelectObject({
                name: 'COSMOS 1408 DEB',
                catalog_identifier: '49821',
                minimum_separation_km: isCamBurn ? '18.52' : isConjunction ? '0.38' : '2.14',
                relative_velocity_kms: '10.82',
                altitude_km: '548.0',
                inclination_deg: '82.5',
                tca: '2026-11-27 14:18:22 UTC',
                collision_probability: isCamBurn ? '1.2e-7' : isConjunction ? '4.8e-3' : '3.4e-5',
                parent_satellite: 'Cosmos 1408 (Soviet Tselina-D ELINT, 1982)',
                rcs_m2: '0.45 m²',
                impact_energy_mj: '84.2 MJ (Equivalent to 20kg TNT)',
              })
            }
          >
            <circle cx="0" cy="0" r="14" fill="none" stroke="#f43f5e" strokeWidth="1.5">
              <animate attributeName="r" values="6;20;6" dur="1.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite" />
            </circle>
            <circle cx="0" cy="0" r="5" fill="#f43f5e" filter="url(#radarBloom)" />
            <text
              x="8"
              y="3"
              fill="#f43f5e"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="bold"
              filter="drop-shadow(0 1px 3px rgba(0,0,0,0.9))"
            >
              COSMOS 1408 DEB
            </text>
          </g>
        )}

        {/* 9. ACTIVE MISSION SATELLITE MARKER */}
        {satPos && (
          <g
            transform={`translate(${satPos.x}, ${satPos.y})`}
            className="cursor-pointer"
            onClick={() =>
              handleSelectObject({
                name: mission?.mission_name || 'Active Mission Spacecraft',
                catalog_identifier: mission?.mission_id || 'AMDSF-SAT-01',
                minimum_separation_km: isCamBurn ? '18.52' : '0.38',
                relative_velocity_kms: '7.59',
                altitude_km: orbitAltitudeScale,
                inclination_deg: incDeg,
                isSatellite: true,
                status: isCamBurn ? 'CAM BURN COMPLETE' : 'PRIMARY TRAJECTORY',
              })
            }
          >
            {/* Thruster Flame Animation during CAM burn */}
            {isCamBurn && (
              <g transform="translate(-14, 0)">
                <ellipse cx="0" cy="0" rx="8" ry="3.5" fill="#10b981" filter="url(#debGlow)" />
                <ellipse cx="-4" cy="0" rx="5" ry="2" fill="#ffffff" />
              </g>
            )}

            {/* Satellite Target Rings */}
            <circle
              cx="0"
              cy="0"
              r="10"
              fill="none"
              stroke={isCamBurn ? '#10b981' : '#00f2fe'}
              strokeWidth="1.5"
              strokeDasharray="4 2"
              className="animate-spin"
              style={{ animationDuration: '6s' }}
            />
            <circle cx="0" cy="0" r="4.5" fill={isCamBurn ? '#10b981' : '#ffffff'} stroke="#0f172a" strokeWidth="1" />
            <text
              x="12"
              y="3"
              fill="#ffffff"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="bold"
              filter="drop-shadow(0 1px 3px rgba(0,0,0,0.9))"
            >
              {mission?.mission_id || 'AMDSF-SAT'}
            </text>
          </g>
        )}

        {/* 10. TELEMETRY CALLOUT OVERLAYS */}
        {/* TOP LEFT: SSA SENSOR RADAR HUD */}
        <g transform="translate(30, 30)">
          <rect
            x="0"
            y="0"
            width="230"
            height="58"
            rx="8"
            fill="#030712"
            stroke="#f43f5e"
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="12"
            y="18"
            fill="#f43f5e"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            SPACE SURVEILLANCE NETWORK (SSN)
          </text>
          <text
            x="12"
            y="34"
            fill="#ffffff"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            LEO Conjunction Shell (500–900 km)
          </text>
          <text
            x="12"
            y="48"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            Tracked Objects: {debrisSwarm.length} in Shell • Screen Radius: 25 km
          </text>
        </g>

        {/* TOP RIGHT: CONJUNCTION INTERCEPT HUD */}
        <g transform="translate(640, 30)">
          <rect
            x="0"
            y="0"
            width="230"
            height="58"
            rx="8"
            fill="#030712"
            stroke={isCamBurn ? '#10b981' : isConjunction ? '#f43f5e' : '#f59e0b'}
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="12"
            y="18"
            fill={isCamBurn ? '#10b981' : isConjunction ? '#f43f5e' : '#f59e0b'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            {isCamBurn
              ? '✅ TRAJECTORY DEFLECTED (SAFE)'
              : isConjunction
              ? '🚨 CRITICAL CONJUNCTION (TCA -02:15)'
              : 'MONITORED CONJUNCTION RISK'}
          </text>
          <text
            x="12"
            y="34"
            fill="#ffffff"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            {isCamBurn ? 'Miss: 18.52 km (CLEARED)' : isConjunction ? 'Miss: 380 meters (CRITICAL)' : 'Miss: 2.14 km (ELEVATED)'}
          </text>
          <text
            x="12"
            y="48"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            Rel Vel: 10.82 km/s • Pc: {isCamBurn ? '1.2e-7' : isConjunction ? '4.8e-3' : '3.4e-5'}
          </text>
        </g>
      </svg>

      {/* TOP STATUS HINT */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#030712]/90 border border-rose-500/35 text-[11px] font-mono text-rose-300 backdrop-blur-md shadow-lg">
        <Target className="w-3.5 h-3.5 text-rose-400" />
        <span>CLICK ANY DEBRIS OBJECT FOR SGP4 CONJUNCTION DOSSIER • DRAG TO ROTATE 3D SHELL</span>
      </div>

      {/* QUICK VIEW TOGGLE SWITCHES (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowDebrisSwarm(!showDebrisSwarm);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showDebrisSwarm
              ? 'bg-rose-950/70 border-rose-500/50 text-rose-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showDebrisSwarm ? 'DEBRIS SWARM: ON' : 'DEBRIS SWARM: OFF'}
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowConjunctionSphere(!showConjunctionSphere);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showConjunctionSphere
              ? 'bg-cyan-950/70 border-cyan-500/50 text-cyan-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showConjunctionSphere ? '25km CONJUNCTION BUBBLE: ON' : 'BUBBLE: OFF'}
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

      {/* SELECTED DEBRIS DOSSIER MODAL DRAWER */}
      {selectedDebris && (
        <div
          className="absolute inset-y-0 right-0 w-full sm:w-96 bg-[#040817]/95 border-l border-rose-500/40 p-5 z-20 overflow-y-auto backdrop-blur-xl shadow-2xl font-mono space-y-4 animate-in slide-in-from-right duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-rose-400 animate-spin" style={{ animationDuration: '8s' }} />
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                {selectedDebris.name || 'DEBRIS OBJECT'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick();
                setSelectedDebris(null);
              }}
              className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">NORAD Catalog ID</span>
              <div className="text-white font-bold mt-0.5">{selectedDebris.catalog_identifier || '49821'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Miss Distance</span>
              <div className={Number(selectedDebris.minimum_separation_km) <= 5 ? 'text-rose-400 font-bold mt-0.5' : 'text-emerald-400 font-bold mt-0.5'}>
                {selectedDebris.minimum_separation_km} km
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Closing Velocity</span>
              <div className="text-amber-300 font-bold mt-0.5">{selectedDebris.relative_velocity_kms} km/s</div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase">Altitude</span>
              <div className="text-white font-bold mt-0.5">{selectedDebris.altitude_km || altKm} km</div>
            </div>
          </div>

          {/* Kinetic Impact Assessment */}
          <div className="p-3.5 rounded-xl bg-black/60 border border-rose-500/30 space-y-2 text-xs">
            <div className="text-rose-300 font-bold uppercase flex items-center justify-between text-[11px]">
              <span>Kinetic Impact Energy</span>
              <Zap className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-white font-bold text-sm">
              {selectedDebris.impact_energy_mj || '84.2 Megajoules'}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              At 10.82 km/s, even a 1-cm fragment carries kinetic energy comparable to an anvil dropped at terminal velocity. Collision results in catastrophic catastrophic spacecraft fragmentation.
            </p>
          </div>

          {/* Parent Satellite & Origin */}
          <div className="p-3 rounded-lg bg-black/50 border border-white/10 text-xs space-y-1">
            <div className="text-[10px] text-slate-400 uppercase">Parent Vehicle / Breakup Event</div>
            <div className="text-cyan-300 font-semibold">{selectedDebris.parent_satellite || 'Cosmos 1408 ASAT Destruction (2021)'}</div>
            <div className="text-[11px] text-slate-400">RCS: {selectedDebris.rcs_m2 || '0.45 m²'} • Radar Return: High</div>
          </div>

          {/* Action Trigger */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                setSelectedDebris(null);
              }}
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
            >
              Close Conjunction Dossier
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
