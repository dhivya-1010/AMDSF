import React, { useState, useEffect, useRef } from 'react';
import { Layers, Globe, Compass, Clock, Zap, Target, Move } from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
} from '../utils/globe3DMath';

/**
 * OrbitalEllipsePreview
 * Renders an interactive 3D Earth globe + 3D Keplerian orbital ellipse visualization
 * for the Mission Planning page:
 * - 3D Click & Drag rotation in any direction
 * - Smooth natural momentum on release
 * - Mouse wheel & pinch-to-zoom
 * - Full 3D continental topography, equatorial axis, and lat/long grid
 * - 3D inclined Keplerian orbit ellipse with altitude scaling
 * - Dynamic visual annotations (Altitude, Inclination, Orbit Regime, Eccentricity)
 * - HUD controls (Zoom in/out, Auto-Rotate toggle, Recenter view)
 */
export default function OrbitalEllipsePreview({ form = {} }) {
  const altKm = Number(form.orbit_altitude) || 550;
  const incDeg = Number(form.orbit_inclination) || 97.6;
  const orbitType = form.orbit_type || 'SSO';
  const durationDays = form.mission_duration || 365;

  // Keplerian orbital dynamics calculations
  const rEarth = 6371; // km
  const rOrbit = rEarth + altKm;
  const mu = 398600; // km^3 / s^2
  const velocityKms = Math.sqrt(mu / rOrbit).toFixed(2);
  const periodMin = (
    (2 * Math.PI * Math.sqrt(Math.pow(rOrbit, 3) / mu)) /
    60
  ).toFixed(1);
  const eccentricity = altKm > 1000 ? '0.0042' : '0.0011';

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
    initialYaw: -60,
    initialPitch: 18,
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.2,
    autoRotateSpeed: 0.12,
  });

  // Animated satellite along orbit
  const [orbitAngle, setOrbitAngle] = useState(35);
  const animFrameRef = useRef(null);

  useEffect(() => {
    let lastTime = performance.now();
    const animate = (time) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      setOrbitAngle((prev) => (prev + dt * 22) % 360);
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  // Geometry in 540x380 SVG space
  const cx = 270;
  const cy = 190;
  const baseRadius = 90;
  const R = baseRadius * zoom;

  // Responsive scale of the ellipse based on altitude (clamped for visual elegance)
  const baseA = Math.min(230, Math.max(160, 160 + (altKm - 300) * 0.08)); // Semi-major axis
  const baseB = Math.min(100, Math.max(65, 65 + (altKm - 300) * 0.035)); // Semi-minor axis
  const a = baseA * zoom;
  const b = baseB * zoom;

  // Inclination tilt angle for 2D perspective
  const tiltDeg = (incDeg - 90) * 0.35;

  // 3D Continents
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);

  // 3D Grid Lines
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);
  const lat60N = generateParallelPath(60, yawRad, pitchRad, cx, cy, R);
  const lat60S = generateParallelPath(-60, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 45, 90, 135, 180, 225, 270, 315].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Animated Satellite craft coordinates along inclined ellipse
  const rad = (orbitAngle * Math.PI) / 180;
  const inclRad = (tiltDeg * Math.PI) / 180;
  const rawX = a * Math.cos(rad);
  const rawY = b * Math.sin(rad);

  const satX = cx + rawX * Math.cos(inclRad) - rawY * Math.sin(inclRad);
  const satY = cy + (rawX * Math.sin(inclRad) + rawY * Math.cos(inclRad)) * Math.cos(pitchRad * 0.4);
  const isSatBehind = Math.sin(rad) < -0.15 && Math.hypot(satX - cx, satY - cy) < R * 0.96;

  return (
    <div className="w-full h-full min-h-[480px] bg-[#0c121e]/95 border border-slate-700/60 rounded-2xl p-5 shadow-2xl backdrop-blur-xl flex flex-col justify-between hud-corner-ticks relative overflow-hidden">
      {/* Figure Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs font-mono relative z-20">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
          <span className="font-bold text-white tracking-wider uppercase">
            FIGURE 2: ORBIT CONFIGURATION & KEPLERIAN GEOMETRY
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold">
            3D INTERACTIVE
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 text-[10px]">
            SGP4 READY
          </span>
        </div>
      </div>

      {/* SVG Canvas for 3D Earth + Orbit Ellipse */}
      <div
        className="relative flex-1 flex items-center justify-center my-2 select-none overflow-hidden"
        style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
        {...handlers}
      >
        <svg
          viewBox="0 0 540 380"
          className="w-full h-full max-h-[380px] pointer-events-none"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <radialGradient id="earthPlanGrad" cx="40%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#0284c7" stopOpacity="0.9" />
              <stop offset="85%" stopColor="#0369a1" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#082f49" stopOpacity="1" />
            </radialGradient>

            <radialGradient id="limbPlanGrad" cx="50%" cy="50%" r="50%">
              <stop offset="82%" stopColor="transparent" />
              <stop offset="96%" stopColor="#38bdf8" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.95" />
            </radialGradient>

            <filter id="planGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Earth Spherical Horizon Clip */}
            <clipPath id="planEarthClip">
              <circle cx={cx} cy={cy} r={R} />
            </clipPath>
          </defs>

          {/* Coordinate Crosshairs */}
          <g opacity="0.15" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="3 3">
            <line x1="40" y1={cy} x2="500" y2={cy} />
            <line x1={cx} y1="30" x2={cx} y2="350" />
            <circle cx={cx} cy={cy} r={Math.min(220, 170 * zoom)} fill="none" />
          </g>

          {/* BACK HALF OF ORBIT ELLIPSE (behind Earth) */}
          <g transform={`rotate(${tiltDeg}, ${cx}, ${cy})`}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={a}
              ry={b}
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.6"
              strokeDasharray="4 4"
              opacity="0.4"
            />
          </g>

          {/* 3D EARTH GLOBE IN CENTER */}
          <g id="planningEarth">
            {/* Atmosphere Glow */}
            <circle cx={cx} cy={cy} r={R * 1.13} fill="url(#limbPlanGrad)" filter="url(#planGlow)" />
            {/* Globe Body */}
            <circle cx={cx} cy={cy} r={R} fill="url(#earthPlanGrad)" stroke="#38bdf8" strokeWidth="1" />

            {/* SPHERICAL CONTENT (CLIPPED TO HORIZON) */}
            <g clipPath="url(#planEarthClip)">
              {/* 3D Dynamic Latitude Parallels */}
              <g stroke="#e0f2fe" strokeWidth="0.6" opacity="0.28" fill="none">
                {latEquator && <path d={latEquator} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 2" />}
                {lat30N && <path d={lat30N} />}
                {lat30S && <path d={lat30S} />}
                {lat60N && <path d={lat60N} />}
                {lat60S && <path d={lat60S} />}
              </g>

              {/* 3D Dynamic Longitude Meridians */}
              <g stroke="#e0f2fe" strokeWidth="0.5" opacity="0.22" fill="none">
                {meridianPaths.map((d, i) => (
                  d ? <path key={i} d={d} /> : null
                ))}
              </g>

              {/* 3D Dynamic Continental Landmasses */}
              <g fill="#10b981" opacity="0.32" stroke="#34d399" strokeWidth="0.7">
                {continentPaths.map((c) => (
                  <path key={c.name} d={c.d} />
                ))}
              </g>

              {/* Day-Night Terminator Line */}
              <path
                d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.4 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
                fill="#030712"
                opacity="0.45"
              />
            </g>
          </g>

          {/* FOREGROUND ORBIT ELLIPSE (With Radiant Cyan Vector) */}
          <g transform={`rotate(${tiltDeg}, ${cx}, ${cy})`}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={a}
              ry={b}
              fill="none"
              stroke="#00f2fe"
              strokeWidth="2.2"
              filter="url(#planGlow)"
            />

            {/* Ascending Node / Line of Nodes indicator */}
            <line
              x1={cx - a}
              y1={cy}
              x2={cx + a}
              y2={cy}
              stroke="#38bdf8"
              strokeWidth="0.8"
              strokeDasharray="3 3"
              opacity="0.5"
            />
          </g>

          {/* ANIMATED SATELLITE CRAFT */}
          <g
            transform={`translate(${satX}, ${satY})`}
            opacity={isSatBehind ? 0.25 : 1}
          >
            <circle cx="0" cy="0" r="12" fill="none" stroke="#00f2fe" strokeWidth="0.8" opacity="0.7">
              <animate attributeName="r" values="6;16;6" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" />
            </circle>
            {/* Solar wings */}
            <rect x="-14" y="-3" width="10" height="6" rx="1" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.6" />
            <rect x="4" y="-3" width="10" height="6" rx="1" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.6" />
            {/* Bus */}
            <circle cx="0" cy="0" r="4" fill="#00f2fe" />
          </g>

          {/* VISUAL ANNOTATION 1: ALTITUDE */}
          <g transform="translate(25, 45)">
            <rect x="0" y="0" width="125" height="40" rx="6" fill="#040918" stroke="#00f2fe" strokeWidth="1" opacity="0.95" />
            <text x="8" y="15" fill="#00f2fe" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="bold">
              ALTITUDE
            </text>
            <text x="8" y="30" fill="#ffffff" fontSize="12" fontFamily="JetBrains Mono" fontWeight="bold">
              {altKm} km
            </text>
            <line x1="125" y1="20" x2={Math.min(220, cx - R * 0.7)} y2={cy - R * 0.4} stroke="#00f2fe" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
            <circle cx={Math.min(220, cx - R * 0.7)} cy={cy - R * 0.4} r="2.5" fill="#00f2fe" />
          </g>

          {/* VISUAL ANNOTATION 2: INCLINATION */}
          <g transform="translate(385, 40)">
            <rect x="0" y="0" width="130" height="40" rx="6" fill="#040918" stroke="#38bdf8" strokeWidth="1" opacity="0.95" />
            <text x="8" y="15" fill="#38bdf8" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="bold">
              INCLINATION
            </text>
            <text x="8" y="30" fill="#ffffff" fontSize="12" fontFamily="JetBrains Mono" fontWeight="bold">
              {incDeg}°
            </text>
            <line x1="0" y1="20" x2={Math.max(320, cx + a * 0.6)} y2={cy - b * 0.6} stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
            <circle cx={Math.max(320, cx + a * 0.6)} cy={cy - b * 0.6} r="2.5" fill="#38bdf8" />
          </g>

          {/* VISUAL ANNOTATION 3: ORBIT TYPE */}
          <g transform="translate(20, 295)">
            <rect x="0" y="0" width="135" height="40" rx="6" fill="#040918" stroke="#10b981" strokeWidth="1" opacity="0.95" />
            <text x="8" y="15" fill="#10b981" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="bold">
              ORBIT REGIME
            </text>
            <text x="8" y="30" fill="#ffffff" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="bold">
              {orbitType}
            </text>
            <line x1="135" y1="20" x2={Math.min(210, cx - a * 0.5)} y2={cy + b * 0.5} stroke="#10b981" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
            <circle cx={Math.min(210, cx - a * 0.5)} cy={cy + b * 0.5} r="2.5" fill="#10b981" />
          </g>

          {/* VISUAL ANNOTATION 4: ECCENTRICITY & DURATION */}
          <g transform="translate(375, 285)">
            <rect x="0" y="0" width="145" height="52" rx="6" fill="#040918" stroke="#f59e0b" strokeWidth="1" opacity="0.95" />
            <text x="8" y="15" fill="#f59e0b" fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="bold">
              ECCENTRICITY
            </text>
            <text x="8" y="28" fill="#ffffff" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="bold">
              e = {eccentricity}
            </text>
            <text x="8" y="44" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono">
              Duration: <strong className="text-amber-300">{durationDays}d</strong>
            </text>
          </g>
        </svg>

        {/* Interaction Hint */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#040814]/80 border border-cyan-500/20 text-[9px] font-mono text-cyan-300/80 backdrop-blur-sm">
          <Move className="w-2.5 h-2.5 text-cyan-400" />
          <span>DRAG TO ROTATE • SCROLL TO ZOOM</span>
        </div>

        {/* HUD Controls */}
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

      {/* Orbit Summary Annotation Bar */}
      <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2 font-mono text-center relative z-20">
        <div className="bg-black/50 p-2 rounded-lg border border-white/10">
          <span className="text-[9px] text-slate-400 block uppercase">Orbital Period</span>
          <span className="text-xs font-bold text-cyan-300 mt-0.5 block">{periodMin} min</span>
        </div>
        <div className="bg-black/50 p-2 rounded-lg border border-white/10">
          <span className="text-[9px] text-slate-400 block uppercase">Orbital Velocity</span>
          <span className="text-xs font-bold text-emerald-400 mt-0.5 block">{velocityKms} km/s</span>
        </div>
        <div className="bg-black/50 p-2 rounded-lg border border-white/10">
          <span className="text-[9px] text-slate-400 block uppercase">Nodal Swath FOV</span>
          <span className="text-xs font-bold text-amber-300 mt-0.5 block">{(altKm * 1.85).toFixed(0)} km</span>
        </div>
      </div>
    </div>
  );
}
