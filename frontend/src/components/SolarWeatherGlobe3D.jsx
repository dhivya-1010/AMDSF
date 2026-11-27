import React, { useState } from 'react';
import {
  SunMedium,
  Move,
  Shield,
  Zap,
  Radio,
  Activity,
  Layers,
  Satellite,
  X,
  AlertTriangle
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
 * SolarWeatherGlobe3D
 * Interactive 3D Planetary Heliophysics & Space Weather Visualization:
 * - 3D Earth Globe with geomagnetic dipole field lines & dynamic auroral oval
 * - Auroral Oval expansion dynamically driven by observed or simulated Kp index
 * - Dynamic Magnetospheric Bow Shock & Magnetopause compression during CME impact
 * - Active Mission Satellite Orbit track passing through Van Allen radiation zones
 * - Drag in any direction to rotate with momentum
 * - Zoom in/out via wheel or pinch
 */
export default function SolarWeatherGlobe3D({
  weather = {},
  mission = {},
  simulationScenario = 'LIVE', // 'LIVE' | 'FLARE' | 'CME' | 'PROTON' | 'SAFE_MODE'
}) {
  const [selectedSatellite, setSelectedSatellite] = useState(false);
  const [showFieldLines, setShowFieldLines] = useState(true);
  const [showRadiationBelts, setShowRadiationBelts] = useState(true);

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
    initialYaw: -35,
    initialPitch: 24, // tilted to see North Pole / Auroral zone
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.3,
    autoRotateSpeed: 0.08,
  });

  const cx = 450;
  const cy = 250;
  const baseRadius = 135;
  const R = baseRadius * zoom;

  const details = weather?.details || {};

  // Simulation Overrides
  let kp = weather?.kp_index != null ? Number(weather.kp_index) : 2.33;
  let solarWindSpeed = details.solar_wind_speed_kms != null ? Number(details.solar_wind_speed_kms) : 473;
  let bz = details.solar_wind_bz_gsm != null ? Number(details.solar_wind_bz_gsm) : 1.0;
  let isStorm = weather?.geomagnetic_storm || kp >= 5;

  if (simulationScenario === 'CME') {
    kp = 8.7;
    solarWindSpeed = 940;
    bz = -18.4;
    isStorm = true;
  } else if (simulationScenario === 'FLARE') {
    kp = Math.max(kp, 4.3);
  } else if (simulationScenario === 'PROTON') {
    kp = Math.max(kp, 5.0);
    isStorm = true;
  } else if (simulationScenario === 'SAFE_MODE') {
    kp = 8.7;
    solarWindSpeed = 940;
    bz = -18.4;
    isStorm = true;
  }

  // 3D Continents & Grid
  const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);

  // Parallels
  const latEquator = generateParallelPath(0, yawRad, pitchRad, cx, cy, R);
  const lat30N = generateParallelPath(30, yawRad, pitchRad, cx, cy, R);
  const lat30S = generateParallelPath(-30, yawRad, pitchRad, cx, cy, R);

  // Dynamic Auroral Oval (Expands equatorward with higher Kp, e.g. 74° down to 48° at extreme Kp 9)
  const auroralLat = Math.max(48, 76 - kp * 3.2);
  const auroralOvalPath = generateParallelPath(auroralLat, yawRad, pitchRad, cx, cy, R, 4);
  const southernAuroralPath = generateParallelPath(-auroralLat, yawRad, pitchRad, cx, cy, R, 4);

  const meridianPaths = [0, 45, 90, 135, 180, 225, 270, 315].map((lon) =>
    generateMeridianPath(lon, yawRad, pitchRad, cx, cy, R)
  );

  // Magnetospheric Bow Shock distance (Compresses dramatically under high solar wind dynamic pressure)
  // Normal quiet = ~1.95 R. Severe CME storm = ~1.32 R (crossing GEO!)
  const compressionRatio = isStorm ? 1.35 : 1.9;
  const bowShockR = R * compressionRatio;

  // Active Mission Satellite Orbital Path (Keplerian Orbit around Earth)
  const missionAlt = mission?.orbit?.altitude_km || 550;
  const orbitR = R * (1 + missionAlt / 6371);
  const orbitPoints = [];
  const satelliteAnomalyDeg = (Date.now() / 80) % 360; // Smooth satellite orbit progression

  for (let u = 0; u <= 360; u += 6) {
    // SSO inclination around 97.6 degrees
    const incRad = (97.6 * Math.PI) / 180;
    const uRad = (u * Math.PI) / 180;
    const orbLat = Math.asin(Math.sin(incRad) * Math.sin(uRad)) * (180 / Math.PI);
    const orbLon = Math.atan2(Math.cos(incRad) * Math.sin(uRad), Math.cos(uRad)) * (180 / Math.PI);
    orbitPoints.push(projectLatLon(orbLat, orbLon, yawRad, pitchRad, cx, cy, orbitR));
  }

  // Active Satellite Position
  const satIncRad = (97.6 * Math.PI) / 180;
  const satURad = (satelliteAnomalyDeg * Math.PI) / 180;
  const satLat = Math.asin(Math.sin(satIncRad) * Math.sin(satURad)) * (180 / Math.PI);
  const satLon = Math.atan2(Math.cos(satIncRad) * Math.sin(satURad), Math.cos(satURad)) * (180 / Math.PI);
  const satPos = projectLatLon(satLat, satLon, yawRad, pitchRad, cx, cy, orbitR);

  return (
    <div
      className="relative w-full h-[480px] sm:h-[530px] rounded-2xl bg-[#030611] border border-cyan-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-cyan-950/20"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <svg
        viewBox="0 0 900 500"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="swEarthGlow" cx="42%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#0369a1" stopOpacity="0.9" />
            <stop offset="85%" stopColor="#082f49" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#030712" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="swAtmoLimb" cx="50%" cy="50%" r="50%">
            <stop offset="82%" stopColor="transparent" />
            <stop offset="94%" stopColor="#38bdf8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#00f2fe" stopOpacity="0.95" />
          </radialGradient>

          {/* Dynamic Auroral Glow Gradient */}
          <linearGradient id="auroraGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isStorm ? '#f43f5e' : '#10b981'} stopOpacity="0.9" />
            <stop offset="50%" stopColor="#00f2fe" stopOpacity="1" />
            <stop offset="100%" stopColor={isStorm ? '#f43f5e' : '#10b981'} stopOpacity="0.9" />
          </linearGradient>

          {/* High Energy Bloom Filter */}
          <filter id="swGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="swEarthClip">
            <circle cx={cx} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* 1. SOLAR WIND STREAM ARROWS (Incoming from Left towards Earth) */}
        <g stroke={isStorm ? '#f43f5e' : '#f59e0b'} strokeWidth={isStorm ? '2' : '1'} opacity={isStorm ? '0.75' : '0.4'}>
          {[100, 160, 220, 250, 280, 340, 400].map((y, i) => (
            <line
              key={i}
              x1="30"
              y1={y}
              x2={cx - bowShockR * (0.88 + 0.1 * Math.abs(y - 250) / 150)}
              y2={y + (y - 250) * 0.15}
              strokeDasharray={isStorm ? '8 4' : '5 5'}
            />
          ))}
        </g>

        {/* 2. VAN ALLEN RADIATION BELTS (Inner proton & Outer electron torus) */}
        {showRadiationBelts && (
          <g fill="none" opacity="0.32">
            {/* Outer Electron Belt (Torus cross-section) */}
            <ellipse
              cx={cx}
              cy={cy}
              rx={R * 2.3}
              ry={R * 1.5}
              stroke="#6366f1"
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            {/* Inner Proton Belt */}
            <ellipse
              cx={cx}
              cy={cy}
              rx={R * 1.45}
              ry={R * 1.15}
              stroke="#ec4899"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          </g>
        )}

        {/* 3. MAGNETOSPHERIC BOW SHOCK & MAGNETOPAUSE (Deflecting Solar Wind) */}
        <path
          d={`M ${cx - bowShockR * 0.75} 80 Q ${cx - bowShockR * 1.2} ${cy} ${cx - bowShockR * 0.75} 420`}
          fill="none"
          stroke={isStorm ? '#f43f5e' : '#38bdf8'}
          strokeWidth={isStorm ? '3' : '2'}
          strokeDasharray={isStorm ? '6 3' : '4 2'}
          opacity={isStorm ? '0.95' : '0.7'}
          filter="url(#swGlow)"
        />

        {/* Magnetotail (Nightside Reconnection Sheets) */}
        <g stroke="#38bdf8" strokeWidth="1" fill="none" opacity="0.4">
          <path d={`M ${cx} ${cy - R * 0.8} C ${cx + R * 2.5} ${cy - R * 1.1}, ${cx + R * 3.2} ${cy - R * 0.6}, 880 ${cy - 80}`} />
          <path d={`M ${cx} ${cy + R * 0.8} C ${cx + R * 2.5} ${cy + R * 1.1}, ${cx + R * 3.2} ${cy + R * 0.6}, 880 ${cy + 80}`} />
        </g>

        {/* 4. DIPOLE MAGNETIC FIELD LINES (Shielding Earth) */}
        {showFieldLines && (
          <g stroke={isStorm ? '#f43f5e' : '#38bdf8'} strokeWidth="1.1" fill="none" opacity={isStorm ? '0.6' : '0.45'}>
            <path d={`M ${cx} ${cy - R * 0.9} C ${cx + R * 1.8} ${cy - R * 1.4}, ${cx + R * 1.8} ${cy + R * 1.4}, ${cx} ${cy + R * 0.9}`} />
            <path d={`M ${cx} ${cy - R * 0.9} C ${cx - R * 1.4} ${cy - R * 1.1}, ${cx - R * 1.4} ${cy + R * 1.1}, ${cx} ${cy + R * 0.9}`} />
            <path d={`M ${cx} ${cy - R * 0.9} C ${cx + R * 1.3} ${cy - R * 1.0}, ${cx + R * 1.3} ${cy + R * 1.0}, ${cx} ${cy + R * 0.9}`} />
            <path d={`M ${cx} ${cy - R * 0.9} C ${cx - R * 1.1} ${cy - R * 0.8}, ${cx - R * 1.1} ${cy + R * 0.8}, ${cx} ${cy + R * 0.9}`} />
          </g>
        )}

        {/* 5. ACTIVE MISSION SATELLITE ORBIT PATH (Around Earth) */}
        <g>
          {orbitPoints.length > 2 && (
            <path
              d={orbitPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'}
              fill="none"
              stroke="#06b6d4"
              strokeWidth="1.4"
              strokeDasharray="4 3"
              opacity="0.8"
            />
          )}

          {/* Active Mission Satellite Marker */}
          {satPos && (
            <g
              transform={`translate(${satPos.x}, ${satPos.y})`}
              className="cursor-pointer"
              onClick={() => {
                playClick();
                setSelectedSatellite(!selectedSatellite);
              }}
            >
              {/* Satellite Pulse Ring */}
              <circle
                r={simulationScenario === 'SAFE_MODE' ? '12' : '8'}
                fill="none"
                stroke={simulationScenario === 'SAFE_MODE' ? '#10b981' : isStorm ? '#f43f5e' : '#38bdf8'}
                strokeWidth="1.8"
                className="animate-ping"
              />
              {/* Satellite Icon Body */}
              <circle
                r="4.5"
                fill={simulationScenario === 'SAFE_MODE' ? '#10b981' : '#ffffff'}
                stroke="#0f172a"
                strokeWidth="1"
              />
              <text
                x="8"
                y="3"
                fill="#ffffff"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="bold"
                filter="drop-shadow(0 1px 3px rgba(0,0,0,0.9))"
              >
                {mission?.mission_id || 'AMDSF-SAT'}
              </text>
            </g>
          )}
        </g>

        {/* 6. ATMOSPHERIC AURA */}
        <circle cx={cx} cy={cy} r={R * 1.14} fill="url(#swAtmoLimb)" filter="url(#swGlow)" />

        {/* 7. SOLID EARTH SPHERE */}
        <circle cx={cx} cy={cy} r={R} fill="url(#swEarthGlow)" stroke="#38bdf8" strokeWidth="1.2" />

        {/* 8. SPHERICAL CONTENT (CLIPPED) */}
        <g clipPath="url(#swEarthClip)">
          {/* Latitude Lines */}
          <g stroke="#7dd3fc" strokeWidth="0.6" opacity="0.25" fill="none">
            {latEquator && <path d={latEquator} stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 2" />}
            {lat30N && <path d={lat30N} />}
            {lat30S && <path d={lat30S} />}
          </g>

          {/* Longitude Lines */}
          <g stroke="#7dd3fc" strokeWidth="0.5" opacity="0.2" fill="none">
            {meridianPaths.map((d, i) => (d ? <path key={i} d={d} /> : null))}
          </g>

          {/* Continents */}
          <g fill="#059669" opacity="0.42" stroke="#10b981" strokeWidth="0.8">
            {continentPaths.map((c) => (
              <path key={c.name} d={c.d} />
            ))}
          </g>

          {/* DYNAMIC AURORAL OVAL (North Polar Ring) */}
          {auroralOvalPath && (
            <path
              d={auroralOvalPath}
              fill="none"
              stroke="url(#auroraGrad)"
              strokeWidth={Math.max(2.5, kp * 1.2)}
              filter="url(#swGlow)"
              opacity="0.95"
            />
          )}

          {/* Southern Auroral Oval */}
          {southernAuroralPath && (
            <path
              d={southernAuroralPath}
              fill="none"
              stroke="url(#auroraGrad)"
              strokeWidth={Math.max(2, kp * 1.0)}
              filter="url(#swGlow)"
              opacity="0.85"
            />
          )}

          {/* Day-Night Terminator Line */}
          <path
            d={`M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} Q ${cx - R * 0.45 * Math.cos(yawRad)} ${cy} ${cx} ${cy - R} Z`}
            fill="#030712"
            opacity="0.48"
          />
        </g>

        {/* 9. TELEMETRY CALLOUT OVERLAYS */}
        {/* AURORAL TELEMETRY CALLOUT */}
        <g transform="translate(30, 30)">
          <rect
            x="0"
            y="0"
            width="220"
            height="58"
            rx="8"
            fill="#030712"
            stroke={isStorm ? '#f43f5e' : '#10b981'}
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="12"
            y="18"
            fill={isStorm ? '#f43f5e' : '#10b981'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            AURORAL OVAL & MAGNETOPAUSE
          </text>
          <text
            x="12"
            y="34"
            fill="#ffffff"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            Kp {kp.toFixed(1)} • {isStorm ? 'G4/G5 STORM ACTIVE' : 'NOMINAL FIELD'}
          </text>
          <text
            x="12"
            y="48"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            Oval Boundary: ~{auroralLat.toFixed(0)}° MLat • Standoff: {(compressionRatio * 5.5).toFixed(1)} Re
          </text>
        </g>

        {/* SOLAR WIND & IMF GSM CALLOUT */}
        <g transform="translate(650, 30)">
          <rect
            x="0"
            y="0"
            width="220"
            height="58"
            rx="8"
            fill="#030712"
            stroke={isStorm ? '#f43f5e' : '#f59e0b'}
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="12"
            y="18"
            fill={isStorm ? '#f43f5e' : '#f59e0b'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            MAGNETOHYDRODYNAMIC INFLOW
          </text>
          <text
            x="12"
            y="34"
            fill="#ffffff"
            fontSize="12"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="bold"
          >
            v = {solarWindSpeed.toFixed(0)} km/s • Bz = {bz > 0 ? `+${bz.toFixed(1)}` : bz.toFixed(1)} nT
          </text>
          <text
            x="12"
            y="48"
            fill="#94a3b8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            Dynamic Pressure: {(solarWindSpeed * 0.0042).toFixed(1)} nPa
          </text>
        </g>
      </svg>

      {/* TOP STATUS HINT */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#030712]/90 border border-cyan-500/35 text-[11px] font-mono text-cyan-300 backdrop-blur-md shadow-lg">
        <Shield className="w-3.5 h-3.5 text-cyan-400" />
        <span>CLICK SATELLITE MARKER FOR DRAG TELEMETRY • DRAG TO ROTATE PLANETARY SHIELD</span>
      </div>

      {/* QUICK VIEW TOGGLE SWITCHES (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowFieldLines(!showFieldLines);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showFieldLines
              ? 'bg-cyan-950/70 border-cyan-500/50 text-cyan-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showFieldLines ? 'B-FIELD: ON' : 'B-FIELD: OFF'}
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowRadiationBelts(!showRadiationBelts);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showRadiationBelts
              ? 'bg-indigo-950/70 border-indigo-500/50 text-indigo-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showRadiationBelts ? 'VAN ALLEN BELTS: ON' : 'VAN ALLEN BELTS: OFF'}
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

      {/* SATELLITE ORBITAL DRAG INSPECTION MODAL DRAWER */}
      {selectedSatellite && (
        <div
          className="absolute inset-y-0 right-0 w-full sm:w-96 bg-[#040817]/95 border-l border-cyan-500/40 p-5 z-20 overflow-y-auto backdrop-blur-xl shadow-2xl font-mono space-y-4 animate-in slide-in-from-right duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Satellite className="w-4 h-4 text-cyan-400" />
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                {mission?.mission_id || 'SPACECRAFT'} TELEMETRY
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick();
                setSelectedSatellite(false);
              }}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 rounded-lg bg-black/50 border border-white/10 space-y-2">
            <div className="text-xs text-cyan-300 font-bold">{mission?.mission_name || 'Active Payload Mission'}</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Altitude</span>
                <div className="text-white font-bold">{missionAlt} km (LEO)</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Inclination</span>
                <div className="text-white font-bold">97.6° SSO</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Orbital Speed</span>
                <div className="text-white font-bold">7.59 km/s</div>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase">Drag Multiplier</span>
                <div className={isStorm ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                  {isStorm ? '3.4x (High Drag)' : '1.0x (Nominal)'}
                </div>
              </div>
            </div>
          </div>

          {/* Operational Status */}
          <div className={`p-3 rounded-lg border text-xs space-y-1.5 ${
            simulationScenario === 'SAFE_MODE'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : isStorm
              ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              : 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300'
          }`}>
            <div className="font-bold uppercase flex items-center justify-between">
              <span>POSTURE: {simulationScenario === 'SAFE_MODE' ? 'SAFE-MODE DEFLECTION' : isStorm ? 'SURGE THREAT' : 'NOMINAL FLIGHT'}</span>
              <Shield className="w-4 h-4" />
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">
              {simulationScenario === 'SAFE_MODE'
                ? 'Solar arrays rotated edge-on to incident plasma flow. Payload optics shuttered. High-voltage power buses depowered. Projected drag reduced by 48%.'
                : isStorm
                ? 'Thermospheric heating is expanding atmospheric scale height at 550 km. Expect orbital decay rate of ~45 meters/day without re-boost thruster firing.'
                : 'Spacecraft navigating nominal low-density exosphere with safe radiation dosage and zero active SEU flags.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
