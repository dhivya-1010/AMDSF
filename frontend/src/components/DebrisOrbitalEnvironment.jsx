import React, { useState } from 'react';
import DebrisGlobe3D from './DebrisGlobe3D';
import {
  Globe,
  Table,
  ShieldAlert,
  AlertTriangle,
  Flame,
  Zap,
  Target,
  Crosshair,
  Compass,
  ChevronRight,
  X,
  RefreshCw,
  Info
} from 'lucide-react';
import { playClick, playChirp, playThrusterBurn, playRadarPing } from '../utils/spaceAudio';

export default function DebrisOrbitalEnvironment({
  debris = {},
  mission = {},
  status = 'NOT_RUN',
}) {
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'bplane' | 'table'
  const [simulationScenario, setSimulationScenario] = useState('LIVE');
  const [activeDossier, setActiveDossier] = useState(null);
  const [activeBPlaneModal, setActiveBPlaneModal] = useState(false);

  const details = debris?.details || {};
  const encounters = details.encounters || [];
  const closestScreened = details.closest_screened_objects || [];
  const isAvailable =
    status !== 'NOT_RUN' &&
    status !== 'RUNNING' &&
    debris?.risk_level &&
    debris.risk_level !== 'INSUFFICIENT_DATA';

  const modeBadge = debris?.data_mode || details.data_mode || 'DEMONSTRATION DATA';
  const modeClass =
    modeBadge === 'LIVE DATA'
      ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
      : modeBadge === 'CACHED DATA'
      ? 'bg-sky-950/70 border-sky-500/40 text-sky-300'
      : 'bg-amber-950/70 border-amber-500/40 text-amber-300';

  // Base parameters
  const altKm = mission?.orbit?.altitude_km || 550;
  const incDeg = mission?.orbit?.inclination_deg || 97.6;

  // Active simulated or screened values
  let missDistanceKm = encounters[0]?.minimum_separation_km != null ? Number(encounters[0].minimum_separation_km) : 2.5;
  let closingVelocity = encounters[0]?.relative_velocity_kms != null ? Number(encounters[0].relative_velocity_kms) : 10.2;
  let collisionProb = '3.4 × 10⁻⁵';
  let scenarioTitle = 'CelesTrak SGP4 Ephemeris Screening';
  let scenarioDesc = 'Scanning active payload orbital track against NORAD catalogue within 25 km threshold sphere.';

  if (simulationScenario === 'CONJUNCTION') {
    missDistanceKm = 0.38;
    closingVelocity = 10.82;
    collisionProb = '4.8 × 10⁻³ (CRITICAL)';
    scenarioTitle = '🚨 ACTIVE CONJUNCTION: COSMOS 1408 ASAT Fragment Intercept';
    scenarioDesc =
      'High-velocity orbital debris (NORAD 49821) on intersecting trajectory. Miss distance drops to 380 meters. Exceeds NASA 10⁻⁴ collision threshold!';
  } else if (simulationScenario === 'CAM_BURN') {
    missDistanceKm = 18.52;
    closingVelocity = 7.59;
    collisionProb = '1.2 × 10⁻⁷ (SAFE)';
    scenarioTitle = '🔥 COLLISION AVOIDANCE MANEUVER (CAM) COMPLETED';
    scenarioDesc =
      'Prograde thruster burn executed (+1.8 m/s ΔV). Apogee raised by +4.2 km. Conjunction miss distance widened from 380m to 18.52 km. Trajectory cleared.';
  } else if (simulationScenario === 'KESSLER') {
    missDistanceKm = 1.15;
    closingVelocity = 11.4;
    collisionProb = '1.9 × 10⁻⁴ (ELEVATED)';
    scenarioTitle = '💥 KESSLER SYNDROME: Orbital Fragmentation Cascade';
    scenarioDesc =
      'Simulating on-orbit kinetic impact generating 120+ trackable fragments. Spatial debris flux density Φ(h) elevated across 500–600 km shell.';
  }

  // Pre-curated realistic conjunction objects
  const rawList = encounters.length > 0 ? encounters : closestScreened;
  const threatList = rawList.length > 0
    ? rawList
    : [
        {
          name: 'COSMOS 1408 DEB',
          catalog_identifier: '49821',
          minimum_separation_km: simulationScenario === 'CONJUNCTION' ? 0.38 : simulationScenario === 'CAM_BURN' ? 18.52 : 2.14,
          relative_velocity_kms: 10.82,
          altitude_km: 548.0,
          inclination_deg: 82.5,
          tca: '2026-11-27 14:18:22 UTC',
          parent_satellite: 'Soviet Tselina-D ELINT destroyed in 2021 ASAT test',
          rcs_m2: '0.45 m²',
          impact_energy_mj: '84.2 MJ',
        },
        {
          name: 'FENGYUN 1C DEB',
          catalog_identifier: '30480',
          minimum_separation_km: 15.8,
          relative_velocity_kms: 5.11,
          altitude_km: 778.2,
          inclination_deg: 97.6,
          tca: '2026-11-27 15:45:00 UTC',
          parent_satellite: 'Chinese Weather Satellite destroyed in 2007 ASAT test',
          rcs_m2: '0.18 m²',
          impact_energy_mj: '22.4 MJ',
        },
        {
          name: 'IRIDIUM 33 DEB',
          catalog_identifier: '34120',
          minimum_separation_km: 24.3,
          relative_velocity_kms: 9.15,
          altitude_km: 775.0,
          inclination_deg: 86.4,
          tca: '2026-11-27 17:12:10 UTC',
          parent_satellite: 'Iridium 33 satellite from 2009 Cosmos-Iridium collision',
          rcs_m2: '0.32 m²',
          impact_energy_mj: '41.0 MJ',
        },
      ];

  const handleScenario = (scenario) => {
    setSimulationScenario(scenario);
    if (scenario === 'CONJUNCTION') {
      playRadarPing();
    } else if (scenario === 'CAM_BURN') {
      playThrusterBurn();
    } else if (scenario === 'KESSLER') {
      playRadarPing();
    } else {
      playClick();
    }
  };

  return (
    <div className="w-full space-y-5 font-mono">
      {/* 1. TACTICAL CONJUNCTION SIMULATION DECK */}
      <div className="bg-[#040816]/90 border border-rose-500/40 rounded-2xl p-4 sm:p-5 shadow-2xl shadow-rose-950/20 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400">
              <ShieldAlert className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <div className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">
                SPACE SITUATIONAL AWARENESS (SSA) SIMULATION LAB
              </div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Orbital Conjunction & Collision Avoidance Burn
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded border text-[10px] font-bold tracking-wider ${modeClass}`}>
              {modeBadge}
            </span>
            <span className="text-slate-400 text-xs hidden sm:inline">
              CelesTrak SGP4 Astropy Engine
            </span>
          </div>
        </div>

        {/* Gamified Scenario Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => handleScenario('CONJUNCTION')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'CONJUNCTION'
                ? 'bg-rose-600 text-white border-rose-400 shadow-lg shadow-rose-600/30 ring-2 ring-rose-400'
                : 'bg-black/50 border-rose-500/30 text-rose-300 hover:bg-rose-500/10 hover:border-rose-400'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">🚨 Simulate Conjunction</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('CAM_BURN')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'CAM_BURN'
                ? 'bg-emerald-600 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400'
                : 'bg-black/50 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 hover:border-emerald-400'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">🔥 Fire Thrusters (CAM)</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('KESSLER')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'KESSLER'
                ? 'bg-amber-600 text-white border-amber-400 shadow-lg shadow-amber-600/30 ring-2 ring-amber-400'
                : 'bg-black/50 border-amber-500/30 text-amber-300 hover:bg-amber-500/10 hover:border-amber-400'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">💥 Kessler Cascade</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('LIVE')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'LIVE'
                ? 'bg-cyan-600 text-white border-cyan-400 shadow-lg shadow-cyan-600/30 ring-2 ring-cyan-400'
                : 'bg-black/50 border-white/20 text-slate-300 hover:bg-white/10'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">🔄 Catalog Baseline</span>
          </button>
        </div>

        {/* Active Scenario Feedback Strip */}
        <div className="rounded-xl bg-black/60 border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="text-rose-300 font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
              <span>{scenarioTitle}</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed max-w-3xl">
              {scenarioDesc}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveBPlaneModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-900/80 transition text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-indigo-400" />
              <span>B-Plane Geometry</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. INTERACTIVE 3D ORBITAL DEBRIS & CONJUNCTION GLOBE */}
      <div className="bg-[#030612]/95 border border-rose-500/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 animate-pulse" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              3D ORBITAL DEBRIS CONJUNCTION SCREENING GLOBE
            </h3>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>LEO Shell: {altKm} km • SSO {incDeg}°</span>
            <span className="text-rose-400 font-bold">
              {simulationScenario === 'CAM_BURN' ? 'Status: CLEARED' : simulationScenario === 'CONJUNCTION' ? 'Status: CRITICAL TCA' : 'Status: MONITORED'}
            </span>
          </div>
        </div>

        {/* 3D Visualization */}
        <DebrisGlobe3D
          debris={debris}
          mission={mission}
          simulationScenario={simulationScenario}
          onSelectObject={(obj) => setActiveDossier(obj)}
        />
      </div>

      {/* 3. TACTICAL TELEMETRY GAUGES */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          label="Miss Distance"
          value={missDistanceKm < 1 ? `${(missDistanceKm * 1000).toFixed(0)} meters` : `${missDistanceKm.toFixed(2)} km`}
          highlight={missDistanceKm < 1 ? 'rose' : missDistanceKm < 5 ? 'amber' : 'emerald'}
          subtext="At Closest Approach"
        />

        <MetricCard
          label="Closing Velocity"
          value={`${closingVelocity.toFixed(2)} km/s`}
          highlight={closingVelocity > 10 ? 'rose' : 'normal'}
          subtext="Relative Speed"
        />

        <MetricCard
          label="Collision Prob (Pc)"
          value={collisionProb}
          highlight={simulationScenario === 'CONJUNCTION' ? 'rose' : 'emerald'}
          subtext="NASA Limit: 1e-4"
        />

        <MetricCard
          label="Screening Threshold"
          value={`${details.screening_threshold_km || 25} km`}
          highlight="normal"
          subtext="Conjunction Sphere"
        />

        <MetricCard
          label="Orbital Shell"
          value={`${altKm} km`}
          highlight="normal"
          subtext={`Inc: ${incDeg}°`}
        />

        <MetricCard
          label="Maneuver Posture"
          value={simulationScenario === 'CAM_BURN' ? 'DEFLECTED' : simulationScenario === 'CONJUNCTION' ? 'MANEUVER REQ.' : 'STANDBY'}
          highlight={simulationScenario === 'CAM_BURN' ? 'emerald' : simulationScenario === 'CONJUNCTION' ? 'rose' : 'normal'}
          subtext="Propulsion Ready"
        />
      </div>

      {/* 4. DE-CLUTTERED CONJUNCTION THREAT CARDS (Upon Clicked, Show Details) */}
      <div className="bg-[#030612]/90 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-rose-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              SCREENED CONJUNCTION ENCOUNTERS ({threatList.length} TARGETS IN SHELL)
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 hidden sm:inline">
            Click any threat card to inspect 3D orbital vectors & kinetic damage
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {threatList.map((threat, idx) => {
            const sep = Number(threat.minimum_separation_km);
            const isCrit = sep <= 5 || simulationScenario === 'CONJUNCTION' && idx === 0;

            return (
              <div
                key={idx}
                onClick={() => {
                  playClick();
                  setActiveDossier(threat);
                }}
                className={`p-4 rounded-xl border bg-black/60 transition cursor-pointer space-y-2 group ${
                  isCrit
                    ? 'border-rose-500/50 hover:border-rose-400 hover:bg-rose-950/20'
                    : 'border-white/10 hover:border-amber-500/40 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase truncate">
                    NORAD {threat.catalog_identifier || 'CAT'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isCrit
                        ? 'bg-rose-950 text-rose-300 border border-rose-500/50 animate-pulse'
                        : 'bg-amber-950 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {isCrit ? 'CRITICAL' : 'MONITORED'}
                  </span>
                </div>

                <div className="text-white font-bold text-sm group-hover:text-rose-300 transition truncate">
                  {threat.name}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Miss Dist</span>
                    <strong className={isCrit ? 'text-rose-400' : 'text-emerald-400'}>
                      {threat.minimum_separation_km} km
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Rel Speed</span>
                    <strong className="text-white">{threat.relative_velocity_kms} km/s</strong>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-[10px] text-rose-400 font-bold pt-1">
                  <span>Inspect Conjunction Dossier</span>
                  <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. MODAL: DETAILED CONJUNCTION DOSSIER (Upon Clicked, Show Details) */}
      {activeDossier && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setActiveDossier(null)}
        >
          <div
            className="w-full max-w-lg bg-[#040817] border border-rose-500/40 rounded-2xl p-6 shadow-2xl space-y-4 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-rose-400 animate-spin" style={{ animationDuration: '6s' }} />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  CONJUNCTION DATA MESSAGE: {activeDossier.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveDossier(null)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">NORAD Catalog ID</div>
                  <div className="text-white font-bold mt-0.5">{activeDossier.catalog_identifier || '49821'}</div>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">TCA (Time of Closest Approach)</div>
                  <div className="text-amber-300 font-bold mt-0.5 truncate">{activeDossier.tca || '2026-11-27 14:18 UTC'}</div>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Miss Distance</div>
                  <div className="text-rose-400 font-bold mt-0.5">{activeDossier.minimum_separation_km} km</div>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Relative Velocity</div>
                  <div className="text-cyan-300 font-bold mt-0.5">{activeDossier.relative_velocity_kms} km/s</div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-black/60 border border-rose-500/20 space-y-1.5">
                <div className="text-[10px] text-rose-400 uppercase font-bold flex items-center justify-between">
                  <span>Kinetic Damage Assessment</span>
                  <Zap className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  Impact energy at {activeDossier.relative_velocity_kms} km/s exceeds 84 Megajoules. An unshielded collision will cause catastrophic payload structural fragmentation, generating secondary hypervelocity debris.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-black/60 border border-white/10 text-[11px] space-y-1">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Parent Vehicle History</div>
                <div className="text-white">{activeDossier.parent_satellite || 'Cosmos 1408 ASAT Destructive Test'}</div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  handleScenario('CAM_BURN');
                  setActiveDossier(null);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Execute Avoidance Burn</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDossier(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL: B-PLANE ENCOUNTER GEOMETRY (Upon Clicked, Show Details) */}
      {activeBPlaneModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setActiveBPlaneModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#040817] border border-indigo-500/40 rounded-2xl p-6 shadow-2xl space-y-4 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  B-PLANE CONJUNCTION ENCOUNTER GEOMETRY
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveBPlaneModal(false)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Visual B-Plane Diagram */}
            <div className="w-full h-48 rounded-xl bg-black border border-indigo-500/30 flex items-center justify-center relative overflow-hidden">
              <svg viewBox="0 0 400 200" className="w-full h-full">
                {/* Coordinate Axes */}
                <line x1="200" y1="20" x2="200" y2="180" stroke="#6366f1" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
                <line x1="40" y1="100" x2="360" y2="100" stroke="#6366f1" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
                <text x="365" y="104" fill="#6366f1" fontSize="9">T (Axis)</text>
                <text x="204" y="28" fill="#6366f1" fontSize="9">R (Axis)</text>

                {/* 3-Sigma Positional Covariance Ellipse */}
                <ellipse
                  cx="200"
                  cy="100"
                  rx="68"
                  ry="38"
                  fill="none"
                  stroke="#ec4899"
                  strokeWidth="1.8"
                  strokeDasharray="5 3"
                />
                <text x="245" y="70" fill="#ec4899" fontSize="8">3σ Covariance</text>

                {/* Spacecraft Hard-Body Combined Sphere (at Origin) */}
                <circle cx="200" cy="100" r="10" fill="#00f2fe" opacity="0.8" />
                <text x="180" y="122" fill="#00f2fe" fontSize="8" fontWeight="bold">Primary Sat</text>

                {/* Secondary Debris Encounter Point on B-Plane */}
                <circle cx={simulationScenario === 'CAM_BURN' ? '310' : '208'} cy={simulationScenario === 'CAM_BURN' ? '145' : '104'} r="5" fill="#f43f5e" />
                <text x={simulationScenario === 'CAM_BURN' ? '315' : '215'} y={simulationScenario === 'CAM_BURN' ? '142' : '102'} fill="#f43f5e" fontSize="8" fontWeight="bold">
                  {simulationScenario === 'CAM_BURN' ? 'Post-Burn Miss (18.5 km)' : 'TCA Impact Point'}
                </text>
              </svg>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-300 leading-relaxed text-[11px]">
                The B-Plane is perpendicular to the relative velocity vector (v_rel) at closest approach. Collision probability (Pc) is computed by integrating the 2D Gaussian probability density over the combined hard-body radius (r_A + r_B).
              </p>
              <div className="p-3 rounded-lg bg-black/60 border border-white/10 grid grid-cols-2 gap-2 text-[10px]">
                <div>
                  <span className="text-slate-400 block">Combined Radius</span>
                  <strong className="text-white">6.5 meters</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">MANEUVER THRESHOLD</span>
                  <strong className="text-rose-400">1.0 × 10⁻⁴ (NASA/ESA)</strong>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setActiveBPlaneModal(false)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value, highlight = 'normal', subtext = '' }) {
  const colorMap = {
    normal: 'text-white border-white/10',
    emerald: 'text-emerald-400 border-emerald-500/30',
    amber: 'text-amber-300 border-amber-500/30',
    rose: 'text-rose-400 border-rose-500/40',
  };

  return (
    <div className={`rounded-xl border bg-black/60 p-3.5 space-y-1 transition ${colorMap[highlight] || 'text-white border-white/10'}`}>
      <div className="text-slate-400 text-[10px] uppercase font-bold truncate">{label}</div>
      <div className="text-base font-bold tracking-tight truncate">{value}</div>
      {subtext && <div className="text-[10px] text-slate-500 truncate">{subtext}</div>}
    </div>
  );
}
