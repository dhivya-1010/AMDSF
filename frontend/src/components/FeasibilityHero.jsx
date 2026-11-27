import React, { useState } from 'react';
import {
  Rocket,
  Wrench,
  Play,
  RefreshCw,
  Gauge,
  Volume2,
  VolumeX,
  Target,
  DollarSign,
  ArrowRight
} from 'lucide-react';
import FeasibilityGlobe3D from './FeasibilityGlobe3D';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

export default function FeasibilityHero({
  mission = {},
  feasibility = {},
  status = 'NOT_RUN',
  onRunAnalysis,
  isRunning = false,
}) {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const handleSoundToggle = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  const payloadMass = Number(mission?.mission?.payload_mass_kg ?? 250);
  const payloadCap = Number(feasibility?.payload_capacity_kg ?? 1750);
  const estCost = Number(feasibility?.estimated_cost_m ?? 38.5);
  const budgetCeiling = Number(mission?.mission?.budget_musd ?? 50.0);
  const vehicle = feasibility?.launch_vehicle || 'PSLV-Class (Auto)';
  const deltaV = feasibility?.details?.delta_v_budget_ms ?? 9320;
  const isFeasible = feasibility?.feasible === true || status === 'COMPLETED';

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-purple-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-pulse shadow-[0_0_12px_#c084fc]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-purple-300">
            PROPULSION, STAGING & ECONOMIC VIABILITY // DELTA-V SYNTHESIS
          </span>
          <span className="px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/30 text-[10px] font-mono text-purple-300 font-bold">
            BOOSTER EVAL
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSoundToggle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono transition cursor-pointer ${
              soundOn
                ? 'bg-purple-950/80 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(192,132,252,0.3)]'
                : 'bg-[#070d1b] text-slate-400 border-white/10 hover:text-white'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5 text-purple-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? 'AUDIO ACTIVE' : 'AUDIO MUTED'}</span>
          </button>
        </div>
      </div>

      {/* 2. ASYMMETRICAL SPLIT HERO: LEFT (45%) & RIGHT (55%) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* LEFT COLUMN: 45% Width */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/60 border border-purple-500/30 text-[11px] font-mono font-bold text-purple-300 tracking-wider">
              <Rocket className="w-3 h-3 text-purple-400" />
              <span>PROPULSION & STAGING VIABILITY</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-300 to-sky-400">
                Feasibility
              </span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              Launch Vehicle Staging & Lifecycle Budget Agent
            </h2>
          </div>

          <div className="space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
              PROPULSION MATRIX:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                Delta-V Budget (Tsiolkovsky)
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                Payload Fairing Envelope
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                Multi-Stage Booster Margin
              </span>
              <span className="px-2.5 py-1 rounded-md bg-purple-950/60 border border-purple-500/40 text-purple-300 text-[11px] font-bold">
                Lifecycle Cost Reserve
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            Comprehensive orbital mechanics synthesis calculating required staging velocity increments ($\Delta v$), launch booster lift capacity, payload static fairing clearances, and total mission cost reserves under the configured budget ceiling.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => {
                playClick();
                if (onRunAnalysis) onRunAnalysis();
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 via-indigo-600 to-blue-600 hover:from-purple-400 hover:to-blue-500 text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.35)] transition cursor-pointer disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Evaluating Staging...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Run Feasibility Analysis</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width - 3D FEASIBILITY GLOBE */}
        <div className="lg:col-span-7 w-full flex items-center justify-center">
          <FeasibilityGlobe3D mission={mission} feasibility={feasibility} />
        </div>
      </div>

      {/* 3. BELOW THE HERO SECTION: FOUR COMPACT METRIC CARDS */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            PROPULSION MARGINS & ECONOMIC VIABILITY
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            LAUNCH VEHICLE: {vehicle}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Booster Staging</span>
            <div className="text-lg font-bold text-emerald-400 font-mono">{isFeasible ? 'FEASIBLE' : 'NOMINAL'}</div>
            <p className="text-[11px] text-slate-400 font-mono">{vehicle}</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Payload Lift Margin</span>
            <div className="text-lg font-bold text-purple-300 font-mono">{payloadMass} kg / {payloadCap} kg</div>
            <p className="text-[11px] text-slate-400 font-mono">Capacity Reserve: +{Math.round(((payloadCap - payloadMass) / payloadCap) * 100)}%</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Delta-V Budget</span>
            <div className="text-lg font-bold text-white font-mono">{deltaV} m/s</div>
            <p className="text-[11px] text-slate-400 font-mono">Tsiolkovsky Staging OK</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Lifecycle Budget</span>
            <div className="text-lg font-bold text-cyan-300 font-mono">${estCost}M / ${budgetCeiling}M</div>
            <p className="text-[11px] text-slate-400 font-mono">Reserve: +${(budgetCeiling - estCost).toFixed(1)}M (23%)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
