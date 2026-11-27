import React, { useState } from 'react';
import {
  Sun,
  Globe,
  Radio,
  Zap,
  Flame,
  Shield,
  Activity,
  AlertTriangle,
  Layers,
  ChevronRight,
  X,
  Volume2,
  RefreshCw,
  Compass,
  ExternalLink,
  Info
} from 'lucide-react';
import SunSolarStormSimulator from './SunSolarStormSimulator';
import SolarWeatherGlobe3D from './SolarWeatherGlobe3D';
import { playClick, playChirp, playThrusterBurn, playRadarPing } from '../utils/spaceAudio';

export default function SolarWeatherEnvironment({
  weather = {},
  mission = {},
  status = 'NOT_RUN',
}) {
  // View mode: 'sun' | 'earth' | 'dual'
  const [viewMode, setViewMode] = useState('sun');

  // Simulation scenario: 'LIVE' | 'FLARE' | 'CME' | 'PROTON' | 'SAFE_MODE'
  const [simulationScenario, setSimulationScenario] = useState('LIVE');

  // Modal drawers for "upon clicked, show details"
  const [activeScaleModal, setActiveScaleModal] = useState(null);
  const [activeDonkiEvent, setActiveDonkiEvent] = useState(null);
  const [activeAlertModal, setActiveAlertModal] = useState(null);

  const details = weather?.details || {};
  const isAvailable =
    status !== 'NOT_RUN' &&
    status !== 'RUNNING' &&
    weather?.status !== 'unavailable' &&
    weather?.kp_index != null;

  const modeBadge = weather?.data_mode || details.data_mode || 'DEMONSTRATION DATA';

  const modeClass =
    modeBadge === 'LIVE DATA'
      ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
      : modeBadge === 'CACHED DATA'
      ? 'bg-sky-950/70 border-sky-500/40 text-sky-300'
      : 'bg-amber-950/70 border-amber-500/40 text-amber-300';

  // Base parameters from backend
  const baseKp = weather?.kp_index != null ? Number(weather.kp_index) : 2.33;
  const baseFlux = details.solar_flux_f107 != null ? Number(details.solar_flux_f107) : 132.0;
  const baseWind = details.solar_wind_speed_kms != null ? Number(details.solar_wind_speed_kms) : 473.0;
  const baseBz = details.solar_wind_bz_gsm != null ? Number(details.solar_wind_bz_gsm) : 1.0;

  // Active simulated or observed telemetry values
  let currentKp = baseKp;
  let currentFlux = baseFlux;
  let currentWind = baseWind;
  let currentBz = baseBz;
  let rScale = details.noaa_scales?.R?.Scale ?? '0';
  let sScale = details.noaa_scales?.S?.Scale ?? '0';
  let gScale = details.noaa_scales?.G?.Scale ?? '0';
  let scenarioTitle = 'NOAA SWPC / NASA DONKI Real-Time Telemetry Stream';
  let scenarioDesc = 'Observed space weather conditions across heliosphere and near-Earth orbital regimes.';

  if (simulationScenario === 'FLARE') {
    currentFlux = 245.0;
    rScale = '3';
    scenarioTitle = 'ACTIVE SIMULATION: X5.8 Solar Flare Eruption (Extreme EUV Burst)';
    scenarioDesc =
      'High-energy electromagnetic radiation arrived in 8 minutes. Severe HF radio blackout (R3) in day-side ionosphere. GNSS signal degradation ~14m.';
  } else if (simulationScenario === 'CME') {
    currentKp = 8.7;
    currentWind = 940.0;
    currentBz = -18.4;
    gScale = '4';
    scenarioTitle = 'ACTIVE SIMULATION: Fast Coronal Mass Ejection (CME) Impact';
    scenarioDesc =
      'Interplanetary shockwave striking magnetosphere at 940 km/s with strong southward Bz (-18.4 nT). Bow shock compressed to 5.8 Re. Severe G4 geomagnetic storm with expansive auroras down to 48° MLat.';
  } else if (simulationScenario === 'PROTON') {
    currentKp = 5.3;
    sScale = '3';
    scenarioTitle = 'ACTIVE SIMULATION: Relativistic Solar Proton Event (SPE S3)';
    scenarioDesc =
      '>100 MeV energetic protons funneling into polar caps along interplanetary field lines. Single Event Upset (SEU) risk for satellite avionics is ELEVATED. Solar array degradation accelerated.';
  } else if (simulationScenario === 'SAFE_MODE') {
    currentKp = 8.7;
    currentWind = 940.0;
    currentBz = -18.4;
    gScale = '4';
    scenarioTitle = 'TACTICAL COUNTERMEASURE: Spacecraft Safe-Mode Posture Activated';
    scenarioDesc =
      'Solar panels feathered edge-on to plasma stream. Sensitive optical instruments shuttered. Reaction wheels desaturated. Drag reduced by 48%. Survivability score: 99.4% NOMINAL.';
  }

  // Calculate thermospheric drag estimate for active mission altitude
  const missionAlt = mission?.orbit?.altitude_km || 550;
  // Drag decay rate in meters/day approx model based on F10.7 and Kp
  const estimatedDecayMetersPerDay = Math.max(
    8,
    Math.round(((currentFlux / 100) * (1 + currentKp * 0.45) * Math.exp((600 - missionAlt) / 120)) * 14)
  );

  const alerts = details.alerts || [
    {
      product_id: 'SWPC-SUM-001',
      issue_datetime: '2026-11-27 06:00 UTC',
      message: 'Quiet to unsettled geomagnetic field conditions. Planetary K-index 2.33. No radio blackouts observed.',
    },
    {
      product_id: 'DONKI-CME-ALERT',
      issue_datetime: '2026-11-26 18:30 UTC',
      message: 'Slow CME detected originating from AR3668. Deflection model indicates non-Earth-directed trajectory.',
    },
  ];

  const cmeList = weather?.recent_events?.length
    ? weather.recent_events
    : [
        {
          activityID: '2026-11-26T14:24:00-CME-001',
          startTime: '2026-11-26 14:24 UTC',
          note: 'Narrow CME streamer with radial speed ~410 km/s. Source region AR3668.',
          sourceLocation: 'S18E42',
          speed: 410,
          halfWidth: 32,
        },
      ];

  const flareList = details.flare_events?.length
    ? details.flare_events
    : [
        {
          flrID: '2026-11-26T08:15:00-FLR-001',
          beginTime: '2026-11-26 08:15 UTC',
          classType: 'C4.2',
          sourceLocation: 'N12W20',
          peakFlux: '4.2e-6 W/m²',
        },
        {
          flrID: '2026-11-25T19:40:00-FLR-002',
          beginTime: '2026-11-25 19:40 UTC',
          classType: 'M1.1',
          sourceLocation: 'S18E42',
          peakFlux: '1.1e-5 W/m²',
        },
      ];

  // Trigger gamified simulation scenarios
  const handleScenario = (scenario) => {
    setSimulationScenario(scenario);
    if (scenario === 'FLARE') {
      playRadarPing();
    } else if (scenario === 'CME') {
      playThrusterBurn();
    } else if (scenario === 'PROTON') {
      playChirp();
    } else if (scenario === 'SAFE_MODE') {
      playThrusterBurn();
    } else {
      playClick();
    }
  };

  return (
    <div className="w-full space-y-5 font-mono">
      {/* 1. TACTICAL SIMULATION & HELIOPHYSICS EXPERIMENT CONTROLLER */}
      <div className="bg-[#040816]/90 border border-amber-500/40 rounded-2xl p-4 sm:p-5 shadow-2xl shadow-amber-950/20 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Sun className="w-4 h-4 animate-spin" style={{ animationDuration: '30s' }} />
            </div>
            <div>
              <div className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                HELIOPHYSICS TACTICAL SIMULATION LAB
              </div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Solar Storm Impact & Safe-Mode Drill
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded border text-[10px] font-bold tracking-wider ${modeClass}`}>
              {modeBadge}
            </span>
            <span className="text-slate-400 text-xs hidden sm:inline">
              NOAA SWPC / NASA DONKI Service
            </span>
          </div>
        </div>

        {/* Gamified Scenario Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <button
            type="button"
            onClick={() => handleScenario('FLARE')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'FLARE'
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/25 ring-2 ring-amber-400'
                : 'bg-black/50 border-amber-500/30 text-amber-300 hover:bg-amber-500/10 hover:border-amber-400'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">💥 X-Class Flare</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('CME')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'CME'
                ? 'bg-rose-600 text-white border-rose-400 shadow-lg shadow-rose-600/30 ring-2 ring-rose-400'
                : 'bg-black/50 border-rose-500/30 text-rose-300 hover:bg-rose-500/10 hover:border-rose-400'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">🌊 Propagate CME</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('PROTON')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'PROTON'
                ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-600/30 ring-2 ring-purple-400'
                : 'bg-black/50 border-purple-500/30 text-purple-300 hover:bg-purple-500/10 hover:border-purple-400'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">⚡ Proton Storm</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('SAFE_MODE')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'SAFE_MODE'
                ? 'bg-emerald-600 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400'
                : 'bg-black/50 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10 hover:border-emerald-400'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">🛡️ Safe-Mode Drill</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenario('LIVE')}
            className={`col-span-2 sm:col-span-1 p-2.5 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
              simulationScenario === 'LIVE'
                ? 'bg-sky-600 text-white border-sky-400 shadow-lg shadow-sky-600/30 ring-2 ring-sky-400'
                : 'bg-black/50 border-white/20 text-slate-300 hover:bg-white/10'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span className="text-[11px] uppercase tracking-wider text-center">🔄 Live Feeds</span>
          </button>
        </div>

        {/* Active Scenario Feedback Strip */}
        <div className="rounded-xl bg-black/60 border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="text-amber-300 font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>{scenarioTitle}</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed max-w-3xl">
              {scenarioDesc}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-slate-400 uppercase">Atmosphere Drag</span>
            <span className="px-2 py-0.5 rounded bg-black/70 border border-amber-500/30 text-amber-300 font-bold text-[11px]">
              ~{estimatedDecayMetersPerDay} m/day
            </span>
          </div>
        </div>
      </div>

      {/* 2. DUAL-PERSPECTIVE 3D HELIOPHYSICS OBSERVATORY */}
      <div className="bg-[#030612]/95 border border-amber-500/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              INTERACTIVE 3D HELIOPHYSICS OBSERVATORY & PLANETARY SHIELD
            </h3>
          </div>

          {/* Perspective View Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/70 border border-white/10">
            <button
              type="button"
              onClick={() => {
                playClick();
                setViewMode('sun');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'sun'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>3D SUN CORONA</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
              setViewMode('earth');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'earth'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>3D EARTH SHIELD</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setViewMode('dual');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewMode === 'dual'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>DUAL SPLIT</span>
            </button>
          </div>
        </div>

        {/* 3D Visualization Viewports */}
        {viewMode === 'sun' && (
          <SunSolarStormSimulator
            simulationScenario={simulationScenario}
            weatherData={weather}
          />
        )}

        {viewMode === 'earth' && (
          <SolarWeatherGlobe3D
            weather={weather}
            mission={mission}
            simulationScenario={simulationScenario}
          />
        )}

        {viewMode === 'dual' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300 px-1">
                <span>SOLAR SOURCE: CORONAL EXPULSION VIEW</span>
                <span className="text-[10px] text-slate-400">SDO AIA FILTER</span>
              </div>
              <SunSolarStormSimulator
                simulationScenario={simulationScenario}
                weatherData={weather}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-300 px-1">
                <span>PLANETARY TARGET: MAGNETOSPHERE DEFENSE</span>
                <span className="text-[10px] text-slate-400">VAN ALLEN & AURORA</span>
              </div>
              <SolarWeatherGlobe3D
                weather={weather}
                mission={mission}
                simulationScenario={simulationScenario}
              />
            </div>
          </div>
        )}
      </div>

      {/* 3. TACTICAL TELEMETRY GAUGES & NOAA 3-SCALE MATRIX */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <TelemetryMetricCard
          label="Kp Geomagnetic Index"
          value={currentKp.toFixed(1)}
          highlight={currentKp >= 5 ? 'rose' : currentKp >= 4 ? 'amber' : 'emerald'}
          subtext={currentKp >= 5 ? 'Storm Active' : 'Quiet / Nominal'}
        />

        <TelemetryMetricCard
          label="F10.7 Solar Flux"
          value={`${currentFlux.toFixed(0)} sfu`}
          highlight={currentFlux > 180 ? 'amber' : 'normal'}
          subtext="Ionospheric Driver"
        />

        <TelemetryMetricCard
          label="Solar Wind Velocity"
          value={`${currentWind.toFixed(0)} km/s`}
          highlight={currentWind > 600 ? 'rose' : 'normal'}
          subtext="Inflow at L1"
        />

        <TelemetryMetricCard
          label="IMF Bz Vector (GSM)"
          value={`${currentBz > 0 ? '+' : ''}${currentBz.toFixed(1)} nT`}
          highlight={currentBz < -5 ? 'rose' : 'normal'}
          subtext={currentBz < 0 ? 'Southward Coupling' : 'Northward Shield'}
        />

        <TelemetryMetricCard
          label="Est. Orbit Decay"
          value={`~${estimatedDecayMetersPerDay} m/day`}
          highlight={estimatedDecayMetersPerDay > 30 ? 'amber' : 'emerald'}
          subtext={`Alt: ${missionAlt} km`}
        />

        <TelemetryMetricCard
          label="Mission Posture"
          value={simulationScenario === 'SAFE_MODE' ? 'SAFE-MODE' : 'NOMINAL'}
          highlight={simulationScenario === 'SAFE_MODE' ? 'emerald' : 'normal'}
          subtext="Spacecraft Bus"
        />
      </div>

      {/* 4. NOAA 3-SCALE SYSTEM CARDS (Clickable for In-Depth Scientific Guidance) */}
      <div className="bg-[#030612]/90 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              NOAA SPACE WEATHER STORM SCALES (CLICK FOR SUBSYSTEM IMPACT ANALYSIS)
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 hidden sm:inline">
            Official 5-Tier Space Weather Operational Matrix
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* R-Scale Card */}
          <div
            onClick={() => {
              playClick();
              setActiveScaleModal({
                scale: 'R',
                level: rScale,
                title: 'Radio Blackout Scale (R-Scale)',
                driver: 'Solar Flare X-Ray & EUV Flux',
                satelliteImpact:
                  'Rapid photo-ionization of the ionospheric D-region. High-Frequency (HF) trans-ionospheric radio absorption. Loss of ground-station comms and degraded GNSS positioning precision by 10-25m.',
                countermeasure:
                  'Switch high-priority telemetry to Ku/Ka band satellite cross-links (TDRSS); apply differential GPS corrections.',
              });
            }}
            className="p-3.5 rounded-xl bg-black/60 border border-white/10 hover:border-amber-500/50 transition cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">NOAA R-SCALE</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                Number(rScale) >= 3 ? 'bg-rose-950 text-rose-300 border border-rose-500/50' : 'bg-black text-amber-300'
              }`}>
                R{rScale} / R5
              </span>
            </div>
            <div className="text-white font-bold text-sm group-hover:text-amber-300 transition">
              Radio Blackout & EUV
            </div>
            <p className="text-[11px] text-slate-400 line-clamp-2">
              Impacts HF communication and GPS signal timing delay across the illuminated sunlit hemisphere.
            </p>
            <div className="flex items-center gap-1 text-[10px] text-amber-400 font-bold">
              <span>View Subsystem Details</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition" />
            </div>
          </div>

          {/* S-Scale Card */}
          <div
            onClick={() => {
              playClick();
              setActiveScaleModal({
                scale: 'S',
                level: sScale,
                title: 'Solar Radiation Storm Scale (S-Scale)',
                driver: 'Relativistic Proton & Heavy Ion Flux (>10 MeV / >100 MeV)',
                satelliteImpact:
                  'Penetration of satellite electronic shielding. High probability of Single Event Upsets (SEU), memory latch-up, star tracker false noise, and accelerated solar cell cover-glass darkening.',
                countermeasure:
                  'Command satellite payload memory scrubbing cycles; power off non-hardened CMOS optical sensors; align bus to minimize proton cross-section.',
              });
            }}
            className="p-3.5 rounded-xl bg-black/60 border border-white/10 hover:border-purple-500/50 transition cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">NOAA S-SCALE</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                Number(sScale) >= 3 ? 'bg-rose-950 text-rose-300 border border-rose-500/50' : 'bg-black text-purple-300'
              }`}>
                S{sScale} / S5
              </span>
            </div>
            <div className="text-white font-bold text-sm group-hover:text-purple-300 transition">
              Solar Radiation Storm
            </div>
            <p className="text-[11px] text-slate-400 line-clamp-2">
              Energetic proton flux causing Single Event Upsets (SEU) in spacecraft microelectronics and star trackers.
            </p>
            <div className="flex items-center gap-1 text-[10px] text-purple-400 font-bold">
              <span>View Subsystem Details</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition" />
            </div>
          </div>

          {/* G-Scale Card */}
          <div
            onClick={() => {
              playClick();
              setActiveScaleModal({
                scale: 'G',
                level: gScale,
                title: 'Geomagnetic Storm Scale (G-Scale)',
                driver: 'Solar Wind CME Dynamic Pressure & Southward IMF Reconnection',
                satelliteImpact:
                  'Thermospheric Joule heating causes exospheric expansion. Neutral atmospheric density at 500-600 km increases up to 300%, quadrupling aerodynamic drag and causing rapid orbital decay.',
                countermeasure:
                  'Prepare electric or chemical propulsion thruster burns for orbital re-boost; feather solar panels edge-on to velocity vector to reduce ballistic coefficient.',
              });
            }}
            className="p-3.5 rounded-xl bg-black/60 border border-white/10 hover:border-rose-500/50 transition cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">NOAA G-SCALE</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                Number(gScale) >= 4 ? 'bg-rose-950 text-rose-300 border border-rose-500/50' : 'bg-black text-cyan-300'
              }`}>
                G{gScale} / G5
              </span>
            </div>
            <div className="text-white font-bold text-sm group-hover:text-rose-300 transition">
              Geomagnetic Storm & Drag
            </div>
            <p className="text-[11px] text-slate-400 line-clamp-2">
              Drives thermospheric Joule heating, orbit decay drag on LEO satellites, and auroral electrojet currents.
            </p>
            <div className="flex items-center gap-1 text-[10px] text-cyan-400 font-bold">
              <span>View Subsystem Details</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition" />
            </div>
          </div>
        </div>
      </div>

      {/* 5. INTERACTIVE DONKI HELIOPHYSICS EVENTS & NOAA ADVISORIES (De-cluttered Cards with Modals) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* NASA DONKI Heliophysics Events */}
        <div className="bg-[#030612]/90 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                NASA DONKI HELIOPHYSICS EVENTS
              </h3>
            </div>
            <span className="text-[10px] text-slate-400">
              {cmeList.length} CME(s) • {flareList.length} Flare(s)
            </span>
          </div>

          <div className="space-y-2">
            {cmeList.map((ev, i) => (
              <div
                key={`cme-${i}`}
                onClick={() => {
                  playClick();
                  setActiveDonkiEvent({
                    type: 'CME (Coronal Mass Ejection)',
                    id: ev.activityID || 'NASA-DONKI-CME',
                    time: ev.startTime || 'Recent Observation',
                    location: ev.sourceLocation || 'Sun Eastern Hemisphere',
                    speed: ev.speed || 470,
                    note: ev.note || 'Narrow-angle coronal plasma expulsion detected by SOHO/LASCO coronagraphs.',
                  });
                }}
                className="p-3 rounded-xl bg-black/50 border border-white/10 hover:border-cyan-500/40 transition cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs text-cyan-300 font-bold group-hover:text-cyan-200 transition">
                    CME: {ev.activityID || 'Coronal Mass Ejection'}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {ev.startTime || 'Observation window'} • Loc: {ev.sourceLocation || '—'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-bold">
                  <span>Inspect</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                </div>
              </div>
            ))}

            {flareList.map((fl, i) => (
              <div
                key={`flare-${i}`}
                onClick={() => {
                  playClick();
                  setActiveDonkiEvent({
                    type: 'Solar Flare Event',
                    id: fl.flrID || 'NASA-DONKI-FLARE',
                    time: fl.beginTime || 'Recent Observation',
                    location: fl.sourceLocation || 'Active Region',
                    classType: fl.classType || 'C-Class',
                    note: `Solar flare event recorded by GOES XRS satellite. Peak flux: ${fl.peakFlux || 'Nominal ionization'}.`,
                  });
                }}
                className="p-3 rounded-xl bg-black/50 border border-white/10 hover:border-amber-500/40 transition cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs text-amber-300 font-bold group-hover:text-amber-200 transition">
                    Solar Flare: {fl.classType || ''} ({fl.flrID || 'FLR'})
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {fl.beginTime || 'Observation window'} • Loc: {fl.sourceLocation || '—'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold">
                  <span>Inspect</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* NOAA SWPC Space Weather Alerts Feed */}
        <div className="bg-[#030612]/90 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                NOAA SWPC ADVISORIES & BULLETINS ({alerts.length})
              </h3>
            </div>
            <span className="text-[10px] text-slate-400">Official Warning Dispatch</span>
          </div>

          <div className="space-y-2">
            {alerts.map((al, i) => (
              <div
                key={`alert-${i}`}
                onClick={() => {
                  playClick();
                  setActiveAlertModal(al);
                }}
                className="p-3 rounded-xl bg-black/50 border border-white/10 hover:border-amber-500/40 transition cursor-pointer flex items-center justify-between group"
              >
                <div className="space-y-0.5 pr-2">
                  <div className="text-xs text-amber-300 font-bold group-hover:text-amber-200 transition">
                    {al.product_id || 'SWPC Bulletin'} • {al.issue_datetime || 'Issued'}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">
                    {al.message}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold shrink-0">
                  <span>Read</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. MODAL DRAWERS (Upon Clicked, Show Details) */}
      {/* A. NOAA Scale Modal */}
      {activeScaleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setActiveScaleModal(null)}
        >
          <div
            className="w-full max-w-lg bg-[#040817] border border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  {activeScaleModal.title} [Level {activeScaleModal.scale}{activeScaleModal.level}]
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveScaleModal(null)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Physical Driver</div>
                <div className="text-amber-300 font-bold mt-0.5">{activeScaleModal.driver}</div>
              </div>

              <div className="p-3 rounded-lg bg-black/60 border border-white/10 space-y-1">
                <div className="text-[10px] text-cyan-400 uppercase font-bold">Spacecraft Subsystem Impact</div>
                <p className="text-slate-300 leading-relaxed text-[11px]">{activeScaleModal.satelliteImpact}</p>
              </div>

              <div className="p-3 rounded-lg bg-black/60 border border-emerald-500/20 space-y-1">
                <div className="text-[10px] text-emerald-400 uppercase font-bold">Recommended Mitigation Countermeasure</div>
                <p className="text-slate-300 leading-relaxed text-[11px]">{activeScaleModal.countermeasure}</p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setActiveScaleModal(null)}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* B. NASA DONKI Event Modal */}
      {activeDonkiEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setActiveDonkiEvent(null)}
        >
          <div
            className="w-full max-w-lg bg-[#040817] border border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-4 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-cyan-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  NASA DONKI SCIENTIFIC RECORD
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveDonkiEvent(null)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Event Type</div>
                  <div className="text-cyan-300 font-bold mt-0.5">{activeDonkiEvent.type}</div>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Activity ID</div>
                  <div className="text-white font-bold mt-0.5 truncate">{activeDonkiEvent.id}</div>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Start Time</div>
                  <div className="text-white font-bold mt-0.5">{activeDonkiEvent.time}</div>
                </div>
                <div className="p-3 rounded-lg bg-black/60 border border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Source Location</div>
                  <div className="text-amber-300 font-bold mt-0.5">{activeDonkiEvent.location}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-black/60 border border-white/10 space-y-1">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Observational Synopsis</div>
                <p className="text-slate-300 leading-relaxed text-[11px]">{activeDonkiEvent.note}</p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setActiveDonkiEvent(null)}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* C. NOAA SWPC Alert Modal */}
      {activeAlertModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setActiveAlertModal(null)}
        >
          <div
            className="w-full max-w-lg bg-[#040817] border border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  OFFICIAL NOAA SWPC BULLETIN
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveAlertModal(null)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-lg bg-black/60 border border-white/10">
                <span className="text-amber-300 font-bold">{activeAlertModal.product_id}</span>
                <span className="text-slate-400">{activeAlertModal.issue_datetime}</span>
              </div>

              <div className="p-4 rounded-xl bg-black border border-amber-500/30 text-amber-100 font-mono text-[11px] whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                {activeAlertModal.message}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setActiveAlertModal(null)}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Close Bulletin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TelemetryMetricCard({ label, value, highlight = 'normal', subtext = '' }) {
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
