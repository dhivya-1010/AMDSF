import React, { useState, useEffect } from 'react';
import { Layers, GitBranch, Cpu, ShieldCheck } from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
  projectLatLon
} from '../utils/globe3DMath';

/**
 * ArchitectureGlobe3D
 * Interactive 3D Earth Globe with 7 Orbiting Pipeline Stage Nodes
 * connected by directed cyber-telemetry data beams:
 * - Profile -> SGP4 Debris -> Space Weather -> Staging Feasibility -> Swath Coverage -> NGBoost -> HITL Director
 */
export default function ArchitectureGlobe3D() {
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
    initialYaw: -50,
    initialPitch: 22,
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
  const baseRadius = 142;
  const R = baseRadius * zoom;

  // 3D Continents & Grid
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 60, 120, 180, 240, 300].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // 7 Sequential Pipeline Stage Nodes orbiting Earth
  const stages = [
    { id: 'S1', name: 'Profile Ingest', inc: 70, alt: 420, color: '#00f2fe' },
    { id: 'S2', name: 'SGP4 Debris', inc: 82, alt: 520, color: '#f43f5e' },
    { id: 'S3', name: 'NOAA Weather', inc: 65, alt: 480, color: '#f59e0b' },
    { id: 'S4', name: 'Booster Feasibility', inc: 45, alt: 400, color: '#a855f7' },
    { id: 'S5', name: 'Ground Swath', inc: 97.6, alt: 560, color: '#38bdf8' },
    { id: 'S6', name: 'NGBoost ML', inc: 75, alt: 600, color: '#6366f1' },
    { id: 'S7', name: 'HITL Director', inc: 55, alt: 460, color: '#10b981' },
  ];

  const nodePositions = stages.map((st, i) => {
    const rOrb = R * (1 + st.alt / 3800);
    const incRad = (st.inc * Math.PI) / 180;
    const curAngle = (timeStep * 0.7 + i * (360 / 7)) % 360;
    const uRad = (curAngle * Math.PI) / 180;
    const lat = Math.asin(Math.sin(incRad) * Math.sin(uRad)) * (180 / Math.PI);
    const lon = Math.atan2(Math.cos(incRad) * Math.sin(uRad), Math.cos(uRad)) * (180 / Math.PI) + i * 30;
    const pt = projectLatLon(lat, lon, yawRad, pitchRad, cx, cy, rOrb);
    return { ...st, ...pt };
  });

  return (
    <div
      className="relative w-full h-[430px] sm:h-[480px] lg:h-[520px] rounded-2xl bg-gradient-to-b from-[#030713] via-[#02050e] to-[#010309] border border-cyan-500/25 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-cyan-950/20"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] bg-gradient-to-tr from-cyan-500/10 via-indigo-600/10 to-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <svg
        viewBox="0 0 660 500"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="archOceanGrad" cx="44%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#0f2b5c" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#081836" stopOpacity="0.95" />
            <stop offset="85%" stopColor="#040b1b" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#01040a" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="archAtmoLimb" cx="50%" cy="50%" r="50%">
            <stop offset="80%" stopColor="transparent" />
            <stop offset="92%" stopColor="#38bdf8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.9" />
          </radialGradient>

          <filter id="archGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="archEarthClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* Atmospheric Limb */}
        <circle cx={cx} cy={cy} r={R * 1.13} fill="url(#archAtmoLimb)" filter="url(#archGlow)" />

        {/* Directed Data Transmission Beams between Sequential Nodes */}
        <g stroke="#00f2fe" strokeWidth="1" strokeDasharray="3 3" opacity="0.45">
          {nodePositions.map((p1, i) => {
            const p2 = nodePositions[(i + 1) % nodePositions.length];
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
              />
            );
          })}
        </g>

        {/* Solid Earth Globe */}
        <circle
          cx={cx}
          cy={cy}
          r={R}
          fill="url(#archOceanGrad)"
          stroke="#00f2fe"
          strokeWidth="1.2"
        />

        {/* Continents & Grid */}
        <g clipPath="url(#archEarthClip)">
          <g stroke="#38bdf8" strokeWidth="0.5" opacity="0.2" fill="none">
            {latEquator && <path d={latEquator} />}
            {lat30N && <path d={lat30N} />}
            {lat30S && <path d={lat30S} />}
            {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
          </g>

          <g fill="#065f46" opacity="0.45" stroke="#10b981" strokeWidth="0.8">
            {continentPaths.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>
        </g>

        {/* 7 Orbiting Pipeline Stage Nodes */}
        {nodePositions.map((node, i) => (
          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
            <circle cx="0" cy="0" r="9" fill="none" stroke={node.color} strokeWidth="1.2" opacity="0.8">
              <animate attributeName="r" values="4;12;4" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx="0" cy="0" r="3.5" fill={node.color} filter="url(#archGlow)" />
            <text
              x="10"
              y="3"
              fill="#ffffff"
              fontSize="8"
              fontFamily="JetBrains Mono"
              fontWeight="bold"
              filter="drop-shadow(0 1px 3px rgba(0,0,0,0.9))"
            >
              {node.id}: {node.name}
            </text>
          </g>
        ))}

        {/* Telemetry Callout */}
        <g transform="translate(20, 20)">
          <rect x="0" y="0" width="180" height="46" rx="6" fill="#030712" stroke="#00f2fe" strokeWidth="0.8" opacity="0.88" />
          <text x="10" y="16" fill="#00f2fe" fontSize="8" fontFamily="JetBrains Mono" fontWeight="bold">
            SWARM NETWORK TOPOLOGY
          </text>
          <text x="10" y="30" fill="#ffffff" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
            07 Traceable Stages
          </text>
          <text x="10" y="41" fill="#94a3b8" fontSize="7" fontFamily="JetBrains Mono">
            Compliance: ISO/IEEE 42010
          </text>
        </g>
      </svg>

      {/* Controls */}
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
