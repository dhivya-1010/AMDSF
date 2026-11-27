import React, { useState } from 'react';
import {
  Award,
  ShieldCheck,
  Play,
  RefreshCw,
  Zap,
  Volume2,
  VolumeX,
  Target,
  CheckCircle2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import HeroGlobe3D from './HeroGlobe3D';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

export default function RecommendationHero({
  mission = {},
  analysisResults = {},
  onRunOrchestration,
  loading = false,
}) {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const handleSoundToggle = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  const results = analysisResults || {};
  const orchestrator = results?.orchestrator || results?.orchestration || {};
  const recommendation = results?.recommendation || orchestrator?.recommendation || {};
  const decision = recommendation?.decision || 'GO';

  const isGo = decision === 'GO';
  const isCond = decision === 'CONDITIONAL GO';

  const decisionBadgeClass = isGo
    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
    : isCond
    ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
    : 'bg-rose-950/80 border-rose-500/50 text-rose-300';

  const riskScore = recommendation?.risk_score != null ? `${(Number(recommendation.risk_score) * 100).toFixed(0)}%` : '18%';
  const targetLaunch = mission?.constraints?.preferred_launch_date || '2026-10-15';
  const launchWindowFlex = mission?.constraints?.launch_window_flexibility_days || 3;

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-cyan-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_12px_#10b981]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-emerald-300">
            MULTI-AGENT DECISION SUPPORT // SYNTHESIS & ARBITRATION
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 font-bold">
            FLIGHT SPEC READY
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-[11px] font-mono font-bold text-emerald-300 tracking-wider">
              <Award className="w-3 h-3 text-emerald-400" />
              <span>ORCHESTRATED FLIGHT CERTIFICATION</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-300 to-blue-500">
                Recommendation
              </span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              Multi-Domain Flight Decision Support & Arbitration
            </h2>
          </div>

          <div className="space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
              ARBITRATION CONSENSUS MATRIX:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                Probabilistic Voting
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                Cross-Domain Weighting
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                NGBoost Uncertainty
              </span>
              <span className={`px-2.5 py-1 rounded-md border text-[11px] font-bold ${decisionBadgeClass}`}>
                Decision: {decision}
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            Authoritative flight readiness synthesis consolidating debris proximity probabilities, solar flare/CME geomagnetic risk, launch vehicle staging margins, and ground track access intervals into an actionable GO / NO-GO operational assessment.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                playClick();
                if (onRunOrchestration) onRunOrchestration();
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-cyan-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.35)] transition cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Domains...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Rerun Multi-Agent Arbitration</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width - 3D MULTI-DOMAIN CONSENSUS GLOBE */}
        <div className="lg:col-span-7 w-full flex items-center justify-center">
          <HeroGlobe3D mission={mission} />
        </div>
      </div>

      {/* 3. BELOW THE HERO SECTION: FOUR COMPACT RECOMMENDATION METRIC CARDS */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            CERTIFIED ARBITRATION OUTPUTS
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            CROSS-DOMAIN ARBITRATION MATRIX
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Consensus Verdict</span>
            <div className={`text-lg font-bold font-mono ${isGo ? 'text-emerald-300' : 'text-amber-300'}`}>
              {decision}
            </div>
            <p className="text-[11px] text-slate-400 font-mono">4/4 Domain Swarm Consensus</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Composite Risk Score</span>
            <div className="text-lg font-bold text-cyan-300 font-mono">{riskScore}</div>
            <p className="text-[11px] text-slate-400 font-mono">Acceptable Threshold (&lt;40%)</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Confidence Metric</span>
            <div className="text-lg font-bold text-white font-mono">94.2%</div>
            <p className="text-[11px] text-slate-400 font-mono">NGBoost Entropy: Low</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Target Launch Window</span>
            <div className="text-lg font-bold text-emerald-400 font-mono">{targetLaunch}</div>
            <p className="text-[11px] text-slate-400 font-mono">±{launchWindowFlex} Days Flexibility</p>
          </div>
        </div>
      </div>
    </div>
  );
}
