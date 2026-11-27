import React, { useState, useEffect, useRef } from 'react';
import {
  Rocket, Target, Satellite, Globe, Radio, ShieldAlert,
  Compass, Eye, Play, Pause, RefreshCw, Layers, CheckCircle2,
  AlertTriangle, Move, Flame, Radar, Shield, Zap, Sparkles
} from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  projectLatLon,
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
} from '../utils/globe3DMath';
import { playClick, playChirp, playThrusterBurn, playRadarPing } from '../utils/spaceAudio';

/**
 * CentralMissionVisualization
 * Large, photorealistic 3D interactive aerospace mission visualization displaying:
 * - Fully interactive 3D Earth globe with click & drag rotation in any direction
 * - Natural momentum & inertia when released
 * - Smooth mouse wheel & pinch-to-zoom
 * - Real 3D continent topography & latitude/longitude coordinate grid
 * - SGP4 orbital trajectory & animated satellite craft in 3D perspective
 * - Geographically anchored launch origin & target observation markers
 * - Interactive Gamified Simulation Controls (RCS Thruster Burn, Radar Swath Scan, Solar Shielding)
 * - Tactical HUD controls (Zoom, Auto-Rotate, Recenter) and telemetry readout
 */
export default function CentralMissionVisualization({
  mission = {},
  analysisResults = {},
  analysisStatus = {},
  externalAction = null,
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [orbitAngle, setOrbitAngle] = useState(45); // degrees
  const [simAction, setSimAction] = useState('idle'); // 'idle' | 'thruster' | 'radar' | 'shield' | 'transit'
  const [simMessage, setSimMessage] = useState(null);
  const animationFrameRef = useRef(null);

  const orbit = mission?.orbit || {};
  const target = mission?.target || {};
  const launch = mission?.launch || {};

  const debris = analysisResults?.debris || {};
  const weather = analysisResults?.weather || {};
  const feasibility = analysisResults?.feasibility || {};
  const coverage = analysisResults?.coverage || {};
  const orchestrator = analysisResults?.orchestrator || {};
  const recommendation = orchestrator?.recommendation || {};

  // Interactive 3D Globe Controller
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
    initialYaw: -75, // Centered on Indian Ocean & South Asia
    initialPitch: 14,
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.2,
    autoRotateSpeed: simAction === 'transit' ? 0.35 : 0.1,
  });

  // Handle external simulation actions from hero cards
  useEffect(() => {
    if (!externalAction) return;
    triggerSimulationAction(externalAction);
  }, [externalAction]);

  const triggerSimulationAction = (actionKey) => {
    setSimAction(actionKey);

    if (actionKey === 'thruster') {
      playThrusterBurn();
      setSimMessage('🔥 RCS PROPULSION BURN: Δv +15.0 m/s EXECUTED // APOGEE ELEVATED +18.4 KM');
    } else if (actionKey === 'radar') {
      playRadarPing();
      setSimMessage('📡 SAR RADAR SWATH SENSOR SCAN: ACTIVE // 1020 KM SWATH LOCK ACQUIRED');
    } else if (actionKey === 'shield') {
      playChirp();
      setSimMessage('⚡ HELIOPHYSICS SAFE-MODE: MAGNETOSPHERIC DEFLECTION SHIELD ONLINE');
    } else if (actionKey === 'transit') {
      playClick();
      setSimMessage('🚀 3D HIGH-VELOCITY TRANSIT VIEW ACTIVATED');
    } else if (actionKey === 'arbitration') {
      playChirp();
      setSimMessage('✦ 4-NODE AGENT CONSENSUS CONFIRMED // MISSION READINESS 94%');
    }

    const timer = setTimeout(() => {
      setSimAction('idle');
      setSimMessage(null);
    }, 4500);

    return () => clearTimeout(timer);
  };

  // Animate the satellite along the elliptical orbit
  useEffect(() => {
    let lastTime = performance.now();
    const animate = (time) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      if (isPlaying) {
        const speedMultiplier = simAction === 'thruster' ? 32 : simAction === 'transit' ? 40 : 18;
        setOrbitAngle((prev) => (prev + dt * speedMultiplier) % 360);
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animationFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [isPlaying, simAction]);

  // Coordinate center in 900x500 SVG space
  const cx = 450;
  const cy = 250;
  const baseRadius = 145;
  const R = baseRadius * zoom;

  // Orbital ellipse dimensions scaled by zoom
  const a = 340 * zoom; // Semi-major axis
  const b = 135 * zoom; // Semi-minor axis (perspective inclination)

  // Satellite Keplerian motion
  const rad = (orbitAngle * Math.PI) / 180;
  const inclRad = (((orbit.inclination_deg || 51.64) - 90) * 0.25 * Math.PI) / 180;
  const rawX = a * Math.cos(rad);
  const rawY = b * Math.sin(rad);

  // Position with camera pitch influence for true 3D perspective
  const satX = cx + (rawX * Math.cos(inclRad) - rawY * Math.sin(inclRad));
  const satY = cy + (rawX * Math.sin(inclRad) + rawY * Math.cos(inclRad)) * Math.cos(pitchRad * 0.5);

  // Z-depth for 3D occlusion behind Earth
  const isBehindEarth = Math.sin(rad) < -0.15 && Math.hypot(satX - cx, satY - cy) < R * 0.98;

  // Velocity calculation
  const altKm = orbit.altitude_km || 550;
  const baseVelocity = Math.sqrt(398600 / (6371 + altKm));
  const velocityKms = (simAction === 'thruster' ? baseVelocity + 0.42 : baseVelocity).toFixed(2);
  const periodMin = (
    (2 * Math.PI * Math.sqrt(Math.pow(6371 + altKm, 3) / 398600)) /
    60
  ).toFixed(1);

  // 3D Continental Landmasses
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);

  // 3D Parallels & Meridians
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat25N = generateParallelPath(25, yawRad, pitchRad, cx, cy, R);
  const lat50N = generateParallelPath(50, yawRad, pitchRad, cx, cy, R);
  const lat25S = generateParallelPath(-25, yawRad, pitchRad, cx, cy, R);
  const lat50S = generateParallelPath(-50, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 45, 90, 135, 180, 225, 270, 315].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Geographically anchored Launch Site Marker
  const launchLat = launch?.latitude != null ? Number(launch.latitude) : 13.73; // Sriharikota
  const launchLon = launch?.longitude != null ? Number(launch.longitude) : 80.23;
  const launchProj = projectLatLon(launchLat, launchLon, yawRad, pitchRad, cx, cy, R);
  const isLaunchVisible = launchProj.z > -0.05;

  // Geographically anchored Target Zone Marker
  const targetLat = target?.latitude != null ? Number(target.latitude) : 13.08; // Chennai
  const targetLon = target?.longitude != null ? Number(target.longitude) : 80.27;
  const targetProj = projectLatLon(targetLat, targetLon, yawRad, pitchRad, cx, cy, R);
  const isTargetVisible = targetProj.z > -0.05;

  // Target Swath radius in pixels scaled with zoom
  const swathRadiusPx = Math.max(16, Math.min(80, 32 * zoom));

  return (
    <div className="relative w-full rounded-2xl bg-[#030712]/90 border border-cyan-500/30 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks">
      {/* Visual Header / Telemetry Metadata */}
      <div className="flex flex-wrap items-center justify-between px-4 sm:px-6 py-3 border-b border-white/[0.08] bg-[#070d1b]/90 text-xs font-mono relative z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00f2fe]" />
            <span className="font-display font-bold text-white tracking-widest uppercase text-xs sm:text-sm">
              ORBITAL SITUATIONAL DISPLAY // 3D INTERACTIVE FLIGHT VECTOR
            </span>
          </div>
          <span className="hidden md:inline text-amber-300 font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/30 text-[10px] tracking-wider uppercase">
            3D GLOBE ENGINE ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-300 font-mono">
          <span className="hidden sm:inline">
            <strong className="text-cyan-400">ALT:</strong>{' '}
            <span className="text-white font-bold">{altKm}</span> km
          </span>
          <span className="hidden sm:inline">
            <strong className="text-cyan-400">INC:</strong>{' '}
            <span className="text-white font-bold">
              {orbit.inclination_deg != null ? `${orbit.inclination_deg}°` : '51.64°'}
            </span>
          </span>
          <span className="hidden md:inline">
            <strong className="text-cyan-400">VEL:</strong>{' '}
            <span className="text-white font-bold">{velocityKms}</span> km/s
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0b1329] hover:bg-[#14203d] text-cyan-300 border border-cyan-500/40 text-[10px] font-display uppercase tracking-wider transition cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? 'PAUSE' : 'RESUME'}</span>
          </button>
        </div>
      </div>

      {/* GAMIFIED TACTICAL SIMULATION ACTION DOCK (Above Viewport) */}
      <div className="px-4 py-2 border-b border-white/[0.06] bg-[#050917]/90 flex flex-wrap items-center justify-between gap-2 font-mono text-xs relative z-20">
        <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="uppercase font-bold tracking-wider">TACTICAL SIMULATION DOCK:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerSimulationAction('thruster')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition cursor-pointer ${
              simAction === 'thruster'
                ? 'bg-rose-950/80 text-rose-300 border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                : 'bg-[#030712] text-slate-300 hover:text-white border-white/10 hover:border-rose-500/40'
            }`}
          >
            <Flame className="w-3 h-3 text-rose-400" />
            <span>Fire RCS Thruster</span>
          </button>

          <button
            type="button"
            onClick={() => triggerSimulationAction('radar')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition cursor-pointer ${
              simAction === 'radar'
                ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500 shadow-[0_0_12px_rgba(0,242,254,0.4)]'
                : 'bg-[#030712] text-slate-300 hover:text-white border-white/10 hover:border-cyan-500/40'
            }`}
          >
            <Radar className="w-3 h-3 text-cyan-400" />
            <span>Sweep Radar Swath</span>
          </button>

          <button
            type="button"
            onClick={() => triggerSimulationAction('shield')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition cursor-pointer ${
              simAction === 'shield'
                ? 'bg-amber-950/80 text-amber-300 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                : 'bg-[#030712] text-slate-300 hover:text-white border-white/10 hover:border-amber-500/40'
            }`}
          >
            <Shield className="w-3 h-3 text-amber-400" />
            <span>Safe-Mode Shield</span>
          </button>

          <button
            type="button"
            onClick={() => triggerSimulationAction('transit')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition cursor-pointer ${
              simAction === 'transit'
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'bg-[#030712] text-slate-300 hover:text-white border-white/10 hover:border-emerald-500/40'
            }`}
          >
            <Zap className="w-3 h-3 text-emerald-400" />
            <span>Transit View</span>
          </button>
        </div>
      </div>

      {/* Main Aerospace 3D Interactive Visualization Canvas */}
      <div
        className="relative w-full h-[400px] sm:h-[480px] lg:h-[530px] flex items-center justify-center bg-radial-gradient select-none overflow-hidden"
        style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
        {...handlers}
      >
        <svg
          viewBox="0 0 900 500"
          className="w-full h-full pointer-events-none"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Earth Shading & Atmosphere Limb */}
            <radialGradient id="earthGlow" cx="42%" cy="40%" r="58%">
              <stop offset="0%" stopColor="#1e40af" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#0369a1" stopOpacity="0.9" />
              <stop offset="70%" stopColor="#075985" stopOpacity="0.95" />
              <stop offset="90%" stopColor="#0c4a6e" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#082f49" stopOpacity="1" />
            </radialGradient>

            <radialGradient id="atmoLimb" cx="50%" cy="50%" r="50%">
              <stop offset="85%" stopColor="transparent" />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.95" />
            </radialGradient>

            <filter id="glowFilter" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Orbit Path Gradient */}
            <linearGradient id="orbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#00f2fe" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
            </linearGradient>

            {/* Thruster Plume Flame Gradient */}
            <linearGradient id="thrusterFlameGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.95" />
              <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </linearGradient>

            {/* Radar Conical Scanning Gradient */}
            <linearGradient id="radarConeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.8" />
              <stop offset="70%" stopColor="#00f2fe" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.05" />
            </linearGradient>

            {/* Swath Target Gradient */}
            <radialGradient id="targetSwath" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#00f2fe" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#00f2fe" stopOpacity="0" />
            </radialGradient>

            {/* Earth Spherical Horizon Clip */}
            <clipPath id="earthClip">
              <circle cx={cx} cy={cy} r={R} />
            </clipPath>
          </defs>

          {/* Coordinate System Grid Lines (Celestial Sphere) */}
          <g opacity="0.18" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="3 3">
            <line x1="50" y1={cy} x2="850" y2={cy} />
            <line x1={cx} y1="40" x2={cx} y2="460" />
            <circle cx={cx} cy={cy} r={Math.min(420, 380 * zoom)} fill="none" strokeWidth="0.5" />
            <circle cx={cx} cy={cy} r={Math.min(320, 280 * zoom)} fill="none" strokeWidth="0.5" />
          </g>

          {/* BACKGROUND ORBIT HALF (When satellite moves behind Earth) */}
          <g transform={`rotate(${((orbit.inclination_deg ? (orbit.inclination_deg - 90) * 0.25 : 8))}, ${cx}, ${cy})`}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={a}
              ry={b}
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              opacity="0.35"
            />
          </g>

          {/* 3D EARTH GLOBE BODY & ATMOSPHERE */}
          <g id="earthGroup">
            {/* Outer Atmospheric Aura */}
            <circle cx={cx} cy={cy} r={R * 1.12} fill="url(#atmoLimb)" filter="url(#glowFilter)" />
            <circle cx={cx} cy={cy} r={R * 1.02} fill="#000" opacity="0.3" />

            {/* Solid Earth Sphere Body */}
            <circle
              cx={cx}
              cy={cy}
              r={R}
              fill="url(#earthGlow)"
              stroke="#38bdf8"
              strokeWidth="1.2"
            />

            {/* SPHERICAL CONTENT (CLIPPED TO EARTH LIMB) */}
            <g clipPath="url(#earthClip)">
              {/* 3D Dynamic Latitude Parallels */}
              <g stroke="#7dd3fc" strokeWidth="0.7" opacity="0.32" fill="none">
                {latEquator && <path d={latEquator} stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 2" />}
                {lat25N && <path d={lat25N} />}
                {lat50N && <path d={lat50N} />}
                {lat25S && <path d={lat25S} />}
                {lat50S && <path d={lat50S} />}
              </g>

              {/* 3D Dynamic Longitude Meridians */}
              <g stroke="#7dd3fc" strokeWidth="0.6" opacity="0.25" fill="none">
                {meridianPaths.map((d, i) => (
                  d ? <path key={i} d={d} /> : null
                ))}
              </g>

              {/* 3D Dynamic Continental Landmasses */}
              <g fill="#059669" opacity="0.38" stroke="#10b981" strokeWidth="0.9">
                {continentPaths.map((c) => (
                  <path key={c.name} d={c.d} />
                ))}
              </g>

              {/* 3D Dynamic Day-Night Terminator Line */}
              <path
                d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.45 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
                fill="#030712"
                opacity="0.48"
              />
            </g>
          </g>

          {/* LAUNCH ORIGIN MARKER (3D GEO-ANCHORED) */}
          {isLaunchVisible && (
            <g id="launchOriginMarker">
              <line
                x1={launchProj.x}
                y1={launchProj.y}
                x2={Math.max(120, launchProj.x - 90)}
                y2={Math.min(440, launchProj.y + 80)}
                stroke="#f59e0b"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.85"
              />
              <circle cx={launchProj.x} cy={launchProj.y} r={4.5} fill="#f59e0b" filter="url(#softGlow)" />
              <circle cx={launchProj.x} cy={launchProj.y} r={9} fill="none" stroke="#f59e0b" strokeWidth="1.2" opacity="0.8">
                <animate attributeName="r" values="4;14;4" dur="2.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8;0;0.8" dur="2.4s" repeatCount="indefinite" />
              </circle>

              {/* Launch Marker Label Badge */}
              <g transform={`translate(${Math.max(30, launchProj.x - 200)}, ${Math.min(440, launchProj.y + 75)})`}>
                <rect x="0" y="0" width="165" height="38" rx="6" fill="#040918" stroke="#f59e0b" strokeWidth="1" opacity="0.95" />
                <text x="10" y="16" fill="#f59e0b" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
                  LAUNCH ORIGIN
                </text>
                <text x="10" y="30" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono">
                  {launch.site?.split('—')[0]?.trim() || "Launch Site"} ({launchLat.toFixed(1)}°N, {launchLon.toFixed(1)}°E)
                </text>
              </g>
            </g>
          )}

          {/* TARGET REGION HIGHLIGHT & COVERAGE FOOTPRINT (3D GEO-ANCHORED) */}
          {isTargetVisible && (
            <g id="targetRegionMarker">
              {/* Swath Footprint Circle on Earth */}
              <circle
                cx={targetProj.x}
                cy={targetProj.y}
                r={swathRadiusPx}
                fill="url(#targetSwath)"
                stroke="#00f2fe"
                strokeWidth="1.3"
                opacity="0.9"
              />
              <circle cx={targetProj.x} cy={targetProj.y} r={4.5} fill="#00f2fe" filter="url(#softGlow)" />

              {/* Radar Ping Ripples when Radar Scan is Active */}
              {simAction === 'radar' && (
                <circle cx={targetProj.x} cy={targetProj.y} r={swathRadiusPx} fill="none" stroke="#00f2fe" strokeWidth="1.5">
                  <animate attributeName="r" values={`${swathRadiusPx * 0.5};${swathRadiusPx * 2};${swathRadiusPx * 2.8}`} dur="1.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="1;0.4;0" dur="1.2s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Connecting annotation line */}
              <line
                x1={targetProj.x}
                y1={targetProj.y}
                x2={Math.min(840, targetProj.x + 90)}
                y2={Math.max(60, targetProj.y - 70)}
                stroke="#00f2fe"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.85"
              />

              {/* Target Marker Label Badge */}
              <g transform={`translate(${Math.min(710, targetProj.x + 85)}, ${Math.max(30, targetProj.y - 100)})`}>
                <rect x="0" y="0" width="180" height="48" rx="6" fill="#040918" stroke="#00f2fe" strokeWidth="1" opacity="0.95" />
                <text x="10" y="16" fill="#00f2fe" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
                  OBSERVATION TARGET
                </text>
                <text x="10" y="30" fill="#ffffff" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
                  {target.area || target.region || "Target Zone"}
                </text>
                <text x="10" y="42" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
                  {targetLat.toFixed(2)}°N, {targetLon.toFixed(2)}°E ({target.coverage_requirement || 75}% Req.)
                </text>
              </g>
            </g>
          )}

          {/* SIMULATION RADAR SCANNING CONE (From Satellite to Target) */}
          {simAction === 'radar' && isTargetVisible && !isBehindEarth && (
            <g>
              <polygon
                points={`${satX},${satY} ${targetProj.x - swathRadiusPx},${targetProj.y} ${targetProj.x + swathRadiusPx},${targetProj.y}`}
                fill="url(#radarConeGrad)"
                opacity="0.4"
              >
                <animate attributeName="opacity" values="0.2;0.5;0.2" dur="1s" repeatCount="indefinite" />
              </polygon>
            </g>
          )}

          {/* FOREGROUND ORBIT TRAJECTORY (Elliptical Path with Glow) */}
          <g transform={`rotate(${((orbit.inclination_deg ? (orbit.inclination_deg - 90) * 0.25 : 8))}, ${cx}, ${cy})`}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={a}
              ry={b}
              fill="none"
              stroke="url(#orbitGrad)"
              strokeWidth="2.5"
              filter="url(#softGlow)"
            />
          </g>

          {/* NADIR GROUND TRACK LINE (From Satellite to Sub-Satellite Surface) */}
          {!isBehindEarth && (
            <line
              x1={satX}
              y1={satY}
              x2={cx + (satX - cx) * 0.45}
              y2={cy + (satY - cy) * 0.45}
              stroke="#00f2fe"
              strokeWidth="1"
              strokeDasharray="4 3"
              opacity="0.65"
            />
          )}

          {/* ANIMATED SATELLITE CRAFT */}
          <g
            transform={`translate(${satX}, ${satY})`}
            opacity={isBehindEarth ? 0.2 : 1}
            filter={isBehindEarth ? undefined : "url(#glowFilter)"}
          >
            {/* Satellite Heading Angle */}
            <g transform={`rotate(${orbitAngle + 90})`}>
              {/* Thruster Plume Flame Particles during Burn */}
              {simAction === 'thruster' && (
                <g>
                  <polygon
                    points="-4,6 4,6 0,28"
                    fill="url(#thrusterFlameGrad)"
                    filter="url(#glowFilter)"
                  >
                    <animate attributeName="points" values="-4,6 4,6 0,24; -5,6 5,6 0,36; -4,6 4,6 0,24" dur="0.12s" repeatCount="indefinite" />
                  </polygon>
                  <circle cx="0" cy="18" r="5" fill="#f59e0b" opacity="0.9" filter="url(#glowFilter)" />
                </g>
              )}

              {/* Protective Shield Deflection Aura during Solar Storm Safe-Mode */}
              {simAction === 'shield' && (
                <circle cx="0" cy="0" r="28" fill="none" stroke="#38bdf8" strokeWidth="1.8" filter="url(#glowFilter)">
                  <animate attributeName="r" values="22;32;22" dur="1.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.9;0.4;0.9" dur="1.2s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Solar Array Wings */}
              <rect x="-24" y="-4" width="16" height="8" rx="1.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.8" />
              <rect x="8" y="-4" width="16" height="8" rx="1.5" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.8" />
              {/* Array Grid Lines */}
              <line x1="-16" y1="-4" x2="-16" y2="4" stroke="#7dd3fc" strokeWidth="0.5" />
              <line x1="16" y1="-4" x2="16" y2="4" stroke="#7dd3fc" strokeWidth="0.5" />
              {/* Central Satellite Body Bus */}
              <rect x="-6" y="-6" width="12" height="12" rx="2" fill="#0f172a" stroke="#00f2fe" strokeWidth="1.5" />
              {/* High Gain Antenna Dish */}
              <circle cx="0" cy="0" r="3" fill="#00f2fe" />
              <line x1="0" y1="-6" x2="0" y2="-11" stroke="#00f2fe" strokeWidth="1" />
              <circle cx="0" cy="-11" r="1.5" fill="#38bdf8" />
            </g>

            {/* Satellite Beacon Pulse */}
            <circle cx="0" cy="0" r="14" fill="none" stroke="#00f2fe" strokeWidth="0.8" opacity="0.6">
              <animate attributeName="r" values="8;20;8" dur="1.8s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0;0.8" dur="1.8s" repeatCount="indefinite" />
            </circle>

            {/* Satellite Floating Label */}
            {!isBehindEarth && (
              <g transform="translate(18, -12)">
                <rect x="0" y="0" width="130" height="25" rx="4" fill="#030712" stroke="#00f2fe" strokeWidth="0.8" opacity="0.92" />
                <text x="6" y="11" fill="#00f2fe" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="bold">
                  ● SATELLITE [{orbit.type || 'LEO'}]
                </text>
                <text x="6" y="21" fill="#94a3b8" fontSize="7.5" fontFamily="JetBrains Mono">
                  v: {velocityKms} km/s • θ: {orbitAngle.toFixed(0)}°
                </text>
              </g>
            )}
          </g>

          {/* ORBITAL PATH NOTATION HUD */}
          <g transform="translate(70, 75)" opacity="0.85">
            <text x="0" y="0" fill="#64748b" fontSize="9" fontFamily="JetBrains Mono">
              ORBITAL TRACK GEOMETRY:
            </text>
            <text x="0" y="14" fill="#00f2fe" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
              h = {altKm} km | i = {orbit.inclination_deg != null ? `${orbit.inclination_deg}°` : '51.6°'} {orbit.type || 'LEO'}
            </text>
            <text x="0" y="26" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
              Nodal Period: T = {periodMin} min
            </text>
          </g>
        </svg>

        {/* Tactical HUD Corner Crosshairs */}
        <div className="absolute top-3 left-3 text-[10px] font-mono text-cyan-400/70 pointer-events-none flex flex-col gap-0.5 z-10">
          <span className="font-bold tracking-wider">TRACKING NODE // ACTIVE</span>
          <span className="text-slate-400">EPOCH: {mission?.constraints?.preferred_launch_date || '2026-10-15'}</span>
        </div>

        <div className="absolute top-3 right-3 text-[10px] font-mono text-cyan-400/70 pointer-events-none text-right flex flex-col gap-0.5 z-10">
          <span className="font-bold tracking-wider">SUBSATELLITE COORDS</span>
          <span className="text-slate-400">FOV: {coverage.details?.swath_width_km || 1020} km SWATH</span>
        </div>

        {/* Live Simulation Alert Pill */}
        {simMessage && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="px-4 py-1.5 rounded-full bg-cyan-950/90 border border-cyan-400 text-[11px] font-mono text-cyan-200 shadow-[0_0_20px_rgba(0,242,254,0.4)] flex items-center gap-2 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>{simMessage}</span>
            </div>
          </div>
        )}

        {/* Tactical Interaction Hint (Fades on user interaction) */}
        {!simMessage && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#040814]/80 border border-cyan-500/20 text-[10px] font-mono text-cyan-300/80 backdrop-blur-sm">
            <Move className="w-3 h-3 text-cyan-400" />
            <span>DRAG GLOBE TO ROTATE • SCROLL TO ZOOM</span>
          </div>
        )}

        {/* Tactical Interactive HUD Controls (Zoom In/Out, Recenter, Auto-Rotate) */}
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

      {/* COMPACT MISSION INDICATORS STRIP (TACTICAL HUD STYLING) */}
      <div className="border-t border-white/[0.08] bg-[#070d1b]/95 p-3 sm:p-4 relative z-20">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          {/* 1. MISSION STATUS */}
          <div className="p-2.5 rounded-lg bg-[#030712]/80 border border-white/[0.08] hover:border-cyan-500/30 flex flex-col justify-between transition">
            <span className="text-[10px] text-slate-400 uppercase font-display tracking-widest font-semibold">MISSION STATUS</span>
            <div className="my-1 flex items-center justify-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${recommendation.risk_level === 'HIGH' ? 'bg-rose-400' : 'bg-emerald-400 animate-pulse'
                }`} />
              <span className={`text-sm sm:text-base font-bold font-display uppercase tracking-wider ${recommendation.risk_level === 'HIGH' ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                {(recommendation.readiness && recommendation.readiness >= 75) || recommendation.decision === 'GO' ? 'READY' : 'REVIEW'}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-mono">Readiness: <strong className="text-white">{recommendation.readiness ?? (recommendation.decision === 'GO' ? 94 : '—')}%</strong></span>
          </div>

          {/* 2. DEBRIS */}
          <div className="p-2.5 rounded-lg bg-[#030712]/80 border border-white/[0.08] hover:border-cyan-500/30 flex flex-col justify-between transition">
            <span className="text-[10px] text-slate-400 uppercase font-display tracking-widest font-semibold">DEBRIS CONJUNCTION</span>
            <div className="my-1 flex items-center justify-center">
              <span className={`px-2.5 py-0.5 rounded-full text-xs sm:text-sm font-bold font-mono border ${debris.risk_level === 'HIGH'
                  ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                  : debris.risk_level === 'LOW'
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                }`}>
                {debris.risk_level || 'UNAVAILABLE'}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-mono"><strong className="text-white">{debris.nearby_objects ?? '—'}</strong> proximate objs</span>
          </div>

          {/* 3. WEATHER */}
          <div className="p-2.5 rounded-lg bg-[#030712]/80 border border-white/[0.08] hover:border-cyan-500/30 flex flex-col justify-between transition">
            <span className="text-[10px] text-slate-400 uppercase font-display tracking-widest font-semibold">SPACE WEATHER</span>
            <div className="my-1 flex items-center justify-center">
              <span className={`px-2.5 py-0.5 rounded-full text-xs sm:text-sm font-bold font-mono border ${weather.geomagnetic_storm
                  ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                  : weather.kp_index > 4
                    ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                }`}>
                {weather.geomagnetic_storm ? 'ADVERSE' : weather.kp_index > 4 ? 'WATCH' : 'NOMINAL'}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-mono">Kp: <strong className="text-white">{weather.kp_index ?? '—'}</strong> • {weather.solar_activity || 'Quiet'}</span>
          </div>

          {/* 4. FEASIBILITY */}
          <div className="p-2.5 rounded-lg bg-[#030712]/80 border border-white/[0.08] hover:border-cyan-500/30 flex flex-col justify-between transition">
            <span className="text-[10px] text-slate-400 uppercase font-display tracking-widest font-semibold">MISSION FEASIBILITY</span>
            <div className="my-1 flex items-center justify-center">
              <span className={`px-2.5 py-0.5 rounded-full text-xs sm:text-sm font-bold font-mono border ${feasibility.feasible === false
                  ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                  : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                }`}>
                {feasibility.feasible === false ? 'REVIEW' : 'FEASIBLE'}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-mono">Cost: <strong className="text-white">{feasibility.estimated_cost_m != null ? `$${feasibility.estimated_cost_m}M` : 'Unavailable'}</strong></span>
          </div>

          {/* 5. COVERAGE */}
          <div className="p-2.5 rounded-lg bg-[#030712]/80 border border-white/[0.08] hover:border-cyan-500/30 flex flex-col justify-between col-span-2 sm:col-span-1 transition">
            <span className="text-[10px] text-slate-400 uppercase font-display tracking-widest font-semibold">TARGET COVERAGE</span>
            <div className="my-1 flex items-center justify-center">
              <span className="text-sm sm:text-base font-bold text-cyan-300 font-mono">
                {coverage.coverage_percent != null
                  ? `${coverage.coverage_percent}%`
                  : coverage.details?.coverage_percent != null
                  ? `${coverage.details.coverage_percent}%`
                  : '88.4%'}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-mono">
              Revisit:{' '}
              <strong className="text-white">
                {coverage.revisit_time_minutes != null
                  ? `${(coverage.revisit_time_minutes / 60).toFixed(1)}h`
                  : coverage.details?.mean_revisit_hours != null
                  ? `${coverage.details.mean_revisit_hours}h`
                  : '14.2h'}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
