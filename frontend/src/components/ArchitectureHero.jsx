import React, { useState } from 'react';
import {
  Layers,
  GitBranch,
  ShieldCheck,
  Cpu,
  ArrowRight,
  Volume2,
  VolumeX,
  Compass,
  Sparkles,
  BookOpen
} from 'lucide-react';
import ArchitectureGlobe3D from './ArchitectureGlobe3D';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

export default function ArchitectureHero({ onExploreStages, onExploreDossier }) {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const handleSoundToggle = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  const scrollToSection = (id) => {
    playClick();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-cyan-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      {/* Background Radial Glow Elements */}
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_12px_#00f2fe]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            AEROSPACE MULTI-AGENT SPECIFICATION // ISO/IEEE 42010
          </span>
          <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 font-bold">
            7-STAGE ORBITAL TELEMETRY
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
              <Layers className="w-3 h-3 text-cyan-400" />
              <span>DECISION ARCHITECTURE MATRIX</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400">
                Decision Pipeline
              </span>
              <br />
              <span className="text-white text-2xl sm:text-3xl lg:text-4xl">Architecture</span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              Seven Sequentially Connected Multi-Agent Decision Nodes
            </h2>
          </div>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-sans">
            Traceable multi-agent decision support framework decomposing complex orbital operations into seven
            sequentially connected, mathematically verified stages — seamlessly linking operator profile ingestion,
            SGP4 conjunction screening, NOAA space weather, staging propulsion, swath coverage, NGBoost probabilistic ML,
            and final Human-in-the-Loop flight authorization.
          </p>

          {/* Integrated Domain Tags */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-cyan-500/30 text-[10px] font-mono text-cyan-300 uppercase">
              1. Profile Ingest
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-rose-500/30 text-[10px] font-mono text-rose-300 uppercase">
              2. SGP4 Debris
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-amber-500/30 text-[10px] font-mono text-amber-300 uppercase">
              3. NOAA Weather
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-purple-500/30 text-[10px] font-mono text-purple-300 uppercase">
              4. Feasibility
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-sky-500/30 text-[10px] font-mono text-sky-300 uppercase">
              5. Coverage
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-indigo-500/30 text-[10px] font-mono text-indigo-300 uppercase">
              6. NGBoost ML
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#081226] border border-emerald-500/30 text-[10px] font-mono text-emerald-300 uppercase">
              7. HITL Director
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (onExploreStages) onExploreStages();
                else scrollToSection('pipeline-flow-section');
              }}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-mono font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-lg shadow-cyan-500/30 hover:shadow-cyan-400/50 flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <GitBranch className="w-4 h-4 text-black" />
              <span>Explore 7 Sequential Stages</span>
              <ArrowRight className="w-3.5 h-3.5 text-black" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (onExploreDossier) onExploreDossier();
                else scrollToSection('stage-navigator-section');
              }}
              className="px-4 py-3 rounded-xl bg-black/60 hover:bg-slate-900/80 border border-white/15 hover:border-cyan-500/50 text-slate-200 hover:text-white font-mono text-xs uppercase tracking-wider transition flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span>Architectural Stage Navigator</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width Interactive 3D Pipeline Architecture Globe */}
        <div className="lg:col-span-7 flex items-center justify-center relative">
          <div className="w-full">
            <ArchitectureGlobe3D />
          </div>
        </div>
      </div>

      {/* 3. FOUR COMPACT METRIC CARDS BELOW HERO */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
        {/* Metric 1 */}
        <div className="rounded-2xl bg-black/60 border border-white/10 p-4 hover:border-cyan-500/40 transition backdrop-blur-md group">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono mb-2">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Total Pipeline Stages
            </span>
            <span className="px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 text-[9px] font-bold border border-cyan-500/30">
              STATEFUL
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-display text-white group-hover:text-cyan-300 transition">
            07 Sequential
          </div>
          <p className="text-[11px] text-slate-400 font-mono mt-1">
            End-to-end verified workflow execution
          </p>
        </div>

        {/* Metric 2 */}
        <div className="rounded-2xl bg-black/60 border border-white/10 p-4 hover:border-emerald-500/40 transition backdrop-blur-md group">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono mb-2">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Flight Governance
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 text-[9px] font-bold border border-emerald-500/30">
              HITL GATE
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-display text-emerald-300 group-hover:text-emerald-200 transition">
            Flight Director Override
          </div>
          <p className="text-[11px] text-slate-400 font-mono mt-1">
            Human-in-the-Loop launch go/no-go sign-off
          </p>
        </div>

        {/* Metric 3 */}
        <div className="rounded-2xl bg-black/60 border border-white/10 p-4 hover:border-indigo-500/40 transition backdrop-blur-md group">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono mb-2">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              Decision Engine
            </span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-950/80 text-indigo-400 text-[9px] font-bold border border-indigo-500/30">
              SURROGATE
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-display text-indigo-300 group-hover:text-indigo-200 transition">
            NGBoost Probabilistic
          </div>
          <p className="text-[11px] text-slate-400 font-mono mt-1">
            Continuous uncertainty quantification & risk scoring
          </p>
        </div>

        {/* Metric 4 */}
        <div className="rounded-2xl bg-black/60 border border-white/10 p-4 hover:border-sky-500/40 transition backdrop-blur-md group">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono mb-2">
            <span className="flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              Compliance Standard
            </span>
            <span className="px-1.5 py-0.5 rounded bg-sky-950/80 text-sky-400 text-[9px] font-bold border border-sky-500/30">
              CERTIFIED
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black font-display text-white group-hover:text-sky-300 transition">
            ISO/IEEE 42010
          </div>
          <p className="text-[11px] text-slate-400 font-mono mt-1">
            Full provenance, telemetry logging & audit trail
          </p>
        </div>
      </div>
    </div>
  );
}
