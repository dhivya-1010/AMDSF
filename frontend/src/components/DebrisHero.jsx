import React, { useState } from 'react';
import {
  ShieldAlert,
  Target,
  Play,
  RefreshCw,
  AlertTriangle,
  Flame,
  Zap,
  Volume2,
  VolumeX,
  Compass,
  ArrowRight
} from 'lucide-react';
import DebrisGlobe3D from './DebrisGlobe3D';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

export default function DebrisHero({
  mission = {},
  debris = {},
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

  const details = debris?.details || {};
  const encounters = details.encounters || [];
  const closestScreened = details.closest_screened_objects || [];
  const leadObj = encounters[0] || closestScreened[0] || null;

  const catalogCount = debris?.objects_analyzed || '28,450+';
  const riskClass = debris?.risk_level || 'LOW RISK';
  const thresholdKm = details.screening_threshold_km || 25;
  const leadMiss = leadObj?.minimum_separation_km != null ? `${Number(leadObj.minimum_separation_km).toFixed(2)} km` : '158.05 km';
  const leadVel = leadObj?.relative_velocity_kms != null ? `${Number(leadObj.relative_velocity_kms).toFixed(2)} km/s` : '5.11 km/s';

  const scrollToContent = (id) => {
    playClick();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-rose-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      {/* Background Radial Glow Elements */}
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 animate-pulse shadow-[0_0_12px_#f43f5e]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-rose-300">
            SPACE SITUATIONAL AWARENESS // SGP4 CONJUNCTION SCREENING
          </span>
          <span className="px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/30 text-[10px] font-mono text-rose-300 font-bold">
            NORAD ACTIVE
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSoundToggle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono transition cursor-pointer ${
              soundOn
                ? 'bg-rose-950/80 text-rose-300 border-rose-500/40 shadow-[0_0_10px_rgba(244,63,94,0.3)]'
                : 'bg-[#070d1b] text-slate-400 border-white/10 hover:text-white'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5 text-rose-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? 'AUDIO ACTIVE' : 'AUDIO MUTED'}</span>
          </button>
        </div>
      </div>

      {/* 2. ASYMMETRICAL SPLIT HERO: LEFT (45%) & RIGHT (55%) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* LEFT COLUMN: 45% Width */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-950/60 border border-rose-500/30 text-[11px] font-mono font-bold text-rose-300 tracking-wider">
              <ShieldAlert className="w-3 h-3 text-rose-400" />
              <span>ORBITAL CONJUNCTION INTELLIGENCE</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-pink-300 to-amber-400">
                Orbital Debris
              </span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              Space Situational Awareness & Evasion System
            </h2>
          </div>

          {/* Subtitle Highlighting Domain Parameters */}
          <div className="space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
              SURVEILLANCE & PROPULSION SPECIFICATIONS:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                SGP4 Propagator (ITRS)
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                CelesTrak GP Catalogs
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                25 km Conjunction Sphere
              </span>
              <span className="px-2.5 py-1 rounded-md bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[11px] font-bold">
                NGBoost ML Risk
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            Continuous orbital surveillance evaluating active mission ephemerides against 28,450+ cataloged space debris fragments. Detects minimum separation distance, relative closing velocities, and simulates autonomous thruster Collision Avoidance Maneuvers (CAM).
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
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 via-rose-600 to-amber-600 hover:from-rose-400 hover:to-amber-500 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(244,63,94,0.35)] transition cursor-pointer disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Evaluating Conjunctions...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Run Debris Analysis</span>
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
              className="px-4 py-2.5 rounded-xl bg-black/60 hover:bg-white/10 border border-white/20 hover:border-rose-500/50 text-slate-200 hover:text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <span>Run Offline Demo</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width - 3D INTERACTIVE DEBRIS GLOBE */}
        <div className="lg:col-span-7 w-full flex items-center justify-center">
          <DebrisGlobe3D debris={debris} mission={mission} />
        </div>
      </div>

      {/* 3. BELOW THE HERO SECTION: FOUR COMPACT DEBRIS METRIC CARDS */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            SGP4 SPACE SURVEILLANCE TELEMETRY STATUS
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            LIVE CATALOG EPHEMERIS BUFFER
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Catalog Analyzed</span>
            <div className="text-lg font-bold text-white font-mono">{catalogCount}</div>
            <p className="text-[11px] text-slate-400 font-mono">CelesTrak Active + Debris</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Conjunction Radius</span>
            <div className="text-lg font-bold text-cyan-300 font-mono">{thresholdKm} km</div>
            <p className="text-[11px] text-slate-400 font-mono">SGP4 Screening Bubble</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Nearest Encounter</span>
            <div className="text-lg font-bold text-rose-400 font-mono">{leadMiss}</div>
            <p className="text-[11px] text-slate-400 font-mono">Rel Vel: {leadVel}</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">AI Risk Assessment</span>
            <div className="text-lg font-bold text-emerald-400 font-mono">{riskClass}</div>
            <p className="text-[11px] text-slate-400 font-mono">NGBoost Probability</p>
          </div>
        </div>
      </div>
    </div>
  );
}
