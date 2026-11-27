import React from 'react';
import { SPACE_STARS } from '../utils/spaceCelestialMath';

/**
 * RealisticSpaceBackdrop
 * High-fidelity deep space background:
 * - 220+ procedural multi-spectral stars (Class O, B, A, F, G, K, M stellar types)
 * - Authentic twinkling and scintillation animations
 * - Interstellar dust nebulae & Milky Way galactic plane gradients
 * - Distant spiral galaxy and stellar diffraction spikes
 */
export default function RealisticSpaceBackdrop({
  width = 900,
  height = 500,
  showNebula = true,
  opacity = 1.0,
}) {
  return (
    <g className="space-backdrop select-none pointer-events-none" opacity={opacity}>
      <defs>
        {/* Deep Space Background Radial Gradient */}
        <radialGradient id="deepSpaceVoid" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#030713" stopOpacity="1" />
          <stop offset="40%" stopColor="#02050e" stopOpacity="1" />
          <stop offset="80%" stopColor="#010309" stopOpacity="1" />
          <stop offset="100%" stopColor="#000205" stopOpacity="1" />
        </radialGradient>

        {/* Interstellar Nebula Dust Clouds */}
        <radialGradient id="nebulaCyan" cx="20%" cy="25%" r="45%">
          <stop offset="0%" stopColor="#0284c7" stopOpacity="0.16" />
          <stop offset="45%" stopColor="#0369a1" stopOpacity="0.08" />
          <stop offset="85%" stopColor="#082f49" stopOpacity="0.02" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="nebulaViolet" cx="82%" cy="65%" r="50%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.14" />
          <stop offset="50%" stopColor="#4338ca" stopOpacity="0.07" />
          <stop offset="85%" stopColor="#312e81" stopOpacity="0.02" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="nebulaMagenta" cx="68%" cy="18%" r="35%">
          <stop offset="0%" stopColor="#ec4899" stopOpacity="0.09" />
          <stop offset="50%" stopColor="#be185d" stopOpacity="0.04" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>

        {/* Distant Spiral Galaxy */}
        <radialGradient id="distantGalaxy" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="25%" stopColor="#cbd5e1" stopOpacity="0.4" />
          <stop offset="60%" stopColor="#64748b" stopOpacity="0.15" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>

        {/* Star Diffraction Spike Filter */}
        <filter id="starSpikeGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* 1. SOLID COSMIC VOID */}
      <rect x="0" y="0" width={width} height={height} fill="url(#deepSpaceVoid)" />

      {/* 2. MILKY WAY & INTERSTELLAR DUST NEBULAE */}
      {showNebula && (
        <g className="nebulae-layer">
          <ellipse cx={width * 0.22} cy={height * 0.28} rx={width * 0.35} ry={height * 0.38} fill="url(#nebulaCyan)" />
          <ellipse cx={width * 0.8} cy={height * 0.65} rx={width * 0.38} ry={height * 0.35} fill="url(#nebulaViolet)" />
          <ellipse cx={width * 0.68} cy={height * 0.18} rx={width * 0.25} ry={height * 0.22} fill="url(#nebulaMagenta)" />
        </g>
      )}

      {/* 3. DISTANT DEEP-SKY CELESTIAL OBJECTS */}
      {/* Distant Spiral Galaxy at (x: 140, y: 390) tilted at 35° */}
      <g transform={`translate(${width * 0.14}, ${height * 0.78}) rotate(-28)`} opacity="0.65">
        <ellipse cx="0" cy="0" rx="16" ry="6" fill="url(#distantGalaxy)" />
        <circle cx="0" cy="0" r="2.2" fill="#ffffff" opacity="0.9" />
        {/* Subtle spiral arms */}
        <path
          d="M -14 2 C -8 7, 6 5, 14 -2"
          stroke="#94a3b8"
          strokeWidth="0.7"
          fill="none"
          opacity="0.4"
        />
        <path
          d="M 14 -2 C 8 -7, -6 -5, -14 2"
          stroke="#94a3b8"
          strokeWidth="0.7"
          fill="none"
          opacity="0.4"
        />
      </g>

      {/* Distant Globular Cluster at (x: 820, y: 120) */}
      <g transform={`translate(${width * 0.84}, ${height * 0.22})`} opacity="0.7">
        <circle cx="0" cy="0" r="1.8" fill="#e0f2fe" />
        <circle cx="-3" cy="2" r="1.1" fill="#ffffff" opacity="0.8" />
        <circle cx="3" cy="-1.5" r="1.2" fill="#fde047" opacity="0.85" />
        <circle cx="1.5" cy="3" r="0.9" fill="#bae6fd" opacity="0.7" />
        <circle cx="-2" cy="-2.5" r="1.0" fill="#fed7aa" opacity="0.75" />
      </g>

      {/* 4. PINPOINT MULTI-SPECTRAL STARFIELD (220+ STARS) */}
      <g className="starfield-layer">
        {SPACE_STARS.map((s) => {
          // Scale coordinates to viewport width and height
          const sx = (s.x / 1000) * width;
          const sy = (s.y / 600) * height;

          // For very bright stars, add 4-point diffraction cross spikes
          const isBright = s.r >= 2.3;

          return (
            <g key={s.id} opacity={s.opacity}>
              {isBright && (
                <g stroke={s.color} strokeWidth="0.6" opacity="0.65" filter="url(#starSpikeGlow)">
                  <line x1={sx - s.r * 2.8} y1={sy} x2={sx + s.r * 2.8} y2={sy} />
                  <line x1={sx} y1={sy - s.r * 2.8} x2={sx} y2={sy + s.r * 2.8} />
                </g>
              )}
              <circle
                cx={sx}
                cy={sy}
                r={s.r}
                fill={s.color}
                className="transition-opacity duration-1000"
                style={{
                  animation: `spaceTwinkle ${s.pulseSpeed}s ease-in-out ${s.delay}s infinite alternate`,
                }}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
