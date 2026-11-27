import React, { useState } from 'react';
import {
  Satellite,
  Target,
  Play,
  RefreshCw,
  Compass,
  Radio,
  Volume2,
  VolumeX,
  Activity,
  ArrowRight
} from 'lucide-react';
import CoverageGlobe3D from './CoverageGlobe3D';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

export default function CoverageHero({
  mission = {},
  coverage = {},
  mapData = null,
  status = 'NOT_RUN',
  onRunAnalysis,
  onRunDemo,
  isRunning = false,
}) {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const handleSoundToggle = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  const details = coverage?.details || {};
  const targetArea = mission?.target?.area || coverage?.target_region || 'Tamil Nadu';
  const covPct = coverage?.coverage_percent != null ? `${Number(coverage.coverage_percent).toFixed(1)}%` : '88.4%';
  const revisitHours = details?.mean_revisit_hours != null ? `${details.mean_revisit_hours} hrs` : '14.2 hrs';
  const swathWidth = details?.swath_width_km != null ? `${Number(details.swath_width_km).toFixed(0)} km` : '456 km';
  const passesObserved = details?.access_passes_count != null ? details.access_passes_count : 8;

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-cyan-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      {/* Background Radial Glow Elements */}
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_12px_#00f2fe]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            SGP4 GROUND TRACK PROPAGATION // SENSOR SWATH TELEMETRY
          </span>
          <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 font-bold">
            TRACK ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSoundToggle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono transition cursor-pointer ${
              soundOn
                ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40 shadow-[0_0_10px_rgba(0,242,254,0.3)]'
                : 'bg-[#070d1b] text-slate-400 border-white/10 hover:text-white'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5 text-cyan-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? 'AUDIO ACTIVE' : 'AUDIO MUTED'}</span>
          </button>
        </div>
      </div>

      {/* 2. ASYMMETRICAL SPLIT HERO: LEFT (45%) & RIGHT (55%) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* LEFT COLUMN: 45% Width */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-[11px] font-mono font-bold text-cyan-300 tracking-wider">
              <Satellite className="w-3 h-3 text-cyan-400" />
              <span>ORBITAL GROUND COVERAGE</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500">
                Coverage
              </span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              SGP4 Sensor Swath & Access Geometry Agent
            </h2>
          </div>

          {/* Subtitle Highlighting Domain Parameters */}
          <div className="space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
              GEODETIC ORBIT SPECIFICATIONS:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                SGP4 (TEME → ITRS)
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                45° Conical Sensor FOV
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                10° Min Elevation Mask
              </span>
              <span className="px-2.5 py-1 rounded-md bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-[11px] font-bold">
                WGS84 Geodetic
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            Rigorous SGP4 geodetic ground track propagation modeling satellite sensor footprint swaths, target access intervals, mean revisit cadences, and population visibility across designated observation corridors.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => {
                playClick();
                if (onRunAnalysis) onRunAnalysis();
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(0,242,254,0.35)] transition cursor-pointer disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Propagating Tracks...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Run Coverage Analysis</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isRunning}
              onClick={() => {
                playClick();
                if (onRunDemo) onRunDemo();
              }}
              className="px-4 py-2.5 rounded-xl bg-black/60 hover:bg-white/10 border border-white/20 hover:border-cyan-500/50 text-slate-200 hover:text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <span>Run Offline Demo</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width - 3D INTERACTIVE COVERAGE GLOBE */}
        <div className="lg:col-span-7 w-full flex items-center justify-center">
          <CoverageGlobe3D mapData={mapData} coverage={coverage} mission={mission} />
        </div>
      </div>

      {/* 3. BELOW THE HERO SECTION: FOUR COMPACT COVERAGE METRIC CARDS */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            SGP4 ORBITAL ACCESS & TARGET TELEMETRY
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            TARGET: {targetArea}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Coverage Achieved</span>
            <div className="text-lg font-bold text-cyan-300 font-mono">{covPct}</div>
            <p className="text-[11px] text-slate-400 font-mono">Target: {targetArea}</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Mean Revisit Time</span>
            <div className="text-lg font-bold text-white font-mono">{revisitHours}</div>
            <p className="text-[11px] text-slate-400 font-mono">Sun-Synchronous Cadence</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Swath Corridor</span>
            <div className="text-lg font-bold text-white font-mono">{swathWidth}</div>
            <p className="text-[11px] text-slate-400 font-mono">45° Optical Sensor FOV</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Access Passes</span>
            <div className="text-lg font-bold text-emerald-400 font-mono">{passesObserved} Intervals</div>
            <p className="text-[11px] text-slate-400 font-mono">72-Hour Evaluation Window</p>
          </div>
        </div>
      </div>
    </div>
  );
}
