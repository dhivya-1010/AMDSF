import React from 'react';
import { Satellite, Target, Move, Radio } from 'lucide-react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import {
  projectLatLon,
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
} from '../utils/globe3DMath';

/**
 * CoverageGlobe3D
 * Fully interactive 3D Earth Globe displaying SGP4 ground tracks,
 * swath corridor, observation target, and satellite telemetry:
 * - Drag in any direction to rotate with momentum
 * - Wheel and pinch-to-zoom
 * - Ground track curves draped over the rotating sphere
 * - Swath footprint circle centered on the target
 */
export default function CoverageGlobe3D({
  mapData = null,
  coverage = {},
  mission = {},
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
    initialYaw: -80,
    initialPitch: 16,
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.3,
    autoRotateSpeed: 0.1,
  });

  const cx = 450;
  const cy = 250;
  const baseRadius = 145;
  const R = baseRadius * zoom;

  // Target coordinates
  const target = mapData?.target_location || mission?.target || {};
  const targetLat = target.lat ?? target.latitude ?? 13.08;
  const targetLon = target.lng ?? target.longitude ?? 80.27;
  const targetName = target.label || target.area || target.region || 'Observation Target';

  const targetProj = projectLatLon(targetLat, targetLon, yawRad, pitchRad, cx, cy, R);
  const isTargetVisible = targetProj.z > -0.05;

  // Satellite position
  const satPos = mapData?.satellite_position || { lat: targetLat + 15, lng: targetLon - 25 };
  const satLat = satPos.lat ?? satPos.latitude ?? 0;
  const satLon = satPos.lng ?? satPos.longitude ?? 0;
  const satProj = projectLatLon(satLat, satLon, yawRad, pitchRad, cx, cy, R * 1.15); // slightly above surface
  const isSatVisible = satProj.z > -0.05;

  // Swath width in px
  const swathWidthKm = mapData?.swath_width_km || coverage?.swath_width_km || 1020;
  const swathRadiusPx = Math.max(18, Math.min(90, (swathWidthKm / 28) * zoom));

  // 3D Continents
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);

  // 3D Grid Lines
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat25N = generateParallelPath(25, yawRad, pitchRad, cx, cy, R);
  const lat50N = generateParallelPath(50, yawRad, pitchRad, cx, cy, R);
  const lat25S = generateParallelPath(-25, yawRad, pitchRad, cx, cy, R);
  const lat50S = generateParallelPath(-50, yawRad, pitchRad, cx, cy, R);

  const meridianPaths = [0, 45, 90, 135, 180, 225, 270, 315].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Project Ground Track Points
  const rawTrack = mapData?.ground_track || [];
  const trackSegments = [];
  let currentSegment = [];

  for (let i = 0; i < rawTrack.length; i++) {
    const pt = rawTrack[i];
    const lat = Array.isArray(pt) ? pt[0] : pt.lat;
    const lon = Array.isArray(pt) ? pt[1] : pt.lng;

    if (lat != null && lon != null) {
      const proj = projectLatLon(Number(lat), Number(lon), yawRad, pitchRad, cx, cy, R);
      if (proj.z > -0.05) {
        currentSegment.push(proj);
      } else {
        if (currentSegment.length > 1) {
          trackSegments.push(currentSegment);
        }
        currentSegment = [];
      }
    }
  }
  if (currentSegment.length > 1) {
    trackSegments.push(currentSegment);
  }

  return (
    <div
      className="relative w-full h-[450px] sm:h-[500px] rounded-xl bg-[#040813] border border-cyan-500/30 overflow-hidden select-none flex items-center justify-center"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <svg
        viewBox="0 0 900 500"
        className="w-full h-full pointer-events-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="covEarthGlow" cx="42%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#0369a1" stopOpacity="0.9" />
            <stop offset="75%" stopColor="#0c4a6e" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="covAtmoLimb" cx="50%" cy="50%" r="50%">
            <stop offset="85%" stopColor="transparent" />
            <stop offset="96%" stopColor="#38bdf8" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.95" />
          </radialGradient>

          <radialGradient id="covTargetSwath" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00f2fe" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#00f2fe" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#00f2fe" stopOpacity="0" />
          </radialGradient>

          <filter id="covSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="covEarthClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* Outer Atmosphere Glow */}
        <circle cx={cx} cy={cy} r={R * 1.12} fill="url(#covAtmoLimb)" filter="url(#covSoftGlow)" />

        {/* Earth Solid Body */}
        <circle cx={cx} cy={cy} r={R} fill="url(#covEarthGlow)" stroke="#38bdf8" strokeWidth="1.2" />

        {/* SPHERICAL CONTENT (CLIPPED TO EARTH LIMB) */}
        <g clipPath="url(#covEarthClip)">
          {/* Latitude Lines */}
          <g stroke="#7dd3fc" strokeWidth="0.6" opacity="0.3" fill="none">
            {latEquator && <path d={latEquator} stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 2" />}
            {lat25N && <path d={lat25N} />}
            {lat50N && <path d={lat50N} />}
            {lat25S && <path d={lat25S} />}
            {lat50S && <path d={lat50S} />}
          </g>

          {/* Longitude Lines */}
          <g stroke="#7dd3fc" strokeWidth="0.5" opacity="0.22" fill="none">
            {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
          </g>

          {/* Continents */}
          <g fill="#059669" opacity="0.38" stroke="#10b981" strokeWidth="0.9">
            {continentPaths.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>

          {/* SGP4 Ground Track Segments Draped Over Earth */}
          {trackSegments.map((seg, idx) => {
            const d = [`M ${seg[0].x.toFixed(1)} ${seg[0].y.toFixed(1)}`];
            for (let j = 1; j < seg.length; j++) {
              d.push(`L ${seg[j].x.toFixed(1)} ${seg[j].y.toFixed(1)}`);
            }
            return (
              <path
                key={`gt-${idx}`}
                d={d.join(' ')}
                fill="none"
                stroke="#00f2fe"
                strokeWidth="2.2"
                strokeDasharray="4 2"
                filter="url(#covSoftGlow)"
              />
            );
          })}

          {/* Day-Night Terminator Line */}
          <path
            d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.45 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
            fill="#030712"
            opacity="0.45"
          />
        </g>

        {/* TARGET OBSERVATION MARKER & SWATH FOOTPRINT */}
        {isTargetVisible && (
          <g id="covTargetMarker">
            {/* Swath footprint */}
            <circle
              cx={targetProj.x}
              cy={targetProj.y}
              r={swathRadiusPx}
              fill="url(#covTargetSwath)"
              stroke="#00f2fe"
              strokeWidth="1.2"
              opacity="0.85"
            />
            <circle cx={targetProj.x} cy={targetProj.y} r={4.5} fill="#f59e0b" filter="url(#covSoftGlow)" />

            <line
              x1={targetProj.x}
              y1={targetProj.y}
              x2={Math.min(820, targetProj.x + 85)}
              y2={Math.max(60, targetProj.y - 65)}
              stroke="#f59e0b"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.8"
            />

            <g transform={`translate(${Math.min(710, targetProj.x + 80)}, ${Math.max(30, targetProj.y - 95)})`}>
              <rect x="0" y="0" width="175" height="42" rx="6" fill="#040918" stroke="#f59e0b" strokeWidth="1" opacity="0.95" />
              <text x="8" y="15" fill="#f59e0b" fontSize="9" fontFamily="JetBrains Mono" fontWeight="bold">
                TARGET REGION
              </text>
              <text x="8" y="28" fill="#ffffff" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
                {targetName}
              </text>
              <text x="8" y="38" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">
                {targetLat.toFixed(2)}°N, {targetLon.toFixed(2)}°E • {swathWidthKm} km Swath
              </text>
            </g>
          </g>
        )}

        {/* SATELLITE CURRENT POSITION */}
        {isSatVisible && (
          <g transform={`translate(${satProj.x}, ${satProj.y})`}>
            <circle cx="0" cy="0" r="14" fill="none" stroke="#00f2fe" strokeWidth="0.8" opacity="0.7">
              <animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" />
            </circle>
            <rect x="-10" y="-3" width="7" height="6" rx="1" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.6" />
            <rect x="3" y="-3" width="7" height="6" rx="1" fill="#0284c7" stroke="#38bdf8" strokeWidth="0.6" />
            <circle cx="0" cy="0" r="3.5" fill="#00f2fe" filter="url(#covSoftGlow)" />

            <g transform="translate(14, -10)">
              <rect x="0" y="0" width="115" height="22" rx="4" fill="#030712" stroke="#00f2fe" strokeWidth="0.8" opacity="0.92" />
              <text x="6" y="10" fill="#00f2fe" fontSize="8" fontFamily="JetBrains Mono" fontWeight="bold">
                SATELLITE POSITION
              </text>
              <text x="6" y="18" fill="#94a3b8" fontSize="7" fontFamily="JetBrains Mono">
                {satLat.toFixed(1)}°N, {satLon.toFixed(1)}°E
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* Interaction Hint */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#040814]/85 border border-cyan-500/25 text-[10px] font-mono text-cyan-300 backdrop-blur-sm">
        <Move className="w-3 h-3 text-cyan-400" />
        <span>DRAG TO ROTATE 3D SGP4 GROUND TRACK • SCROLL TO ZOOM</span>
      </div>

      {/* Tactical HUD Controls */}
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
