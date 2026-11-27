import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  SunMedium,
  Rocket,
  Satellite,
  Compass,
  ArrowRight,
  Layers,
  Zap,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';
import HeroGlobe3D from './HeroGlobe3D';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

/**
 * SpaceMissionHero
 * Modern Asymmetrical Split Hero Layout (Two-Column Hero):
 * - Left Section (45%):
 *   - Prominent AMDSF Title & Mission Control C2 header
 *   - Description of the Agentic Multi-Domain Space Mission Decision Support Framework
 *   - Four Domain Subtitle Tags (Orbital Debris, Space Weather, Mission Feasibility, Satellite Coverage)
 *   - Primary Action Buttons: "Explore Mission Dashboard" & "View Architecture"
 * - Right Section (55%):
 *   - Interactive 3D Earth Globe with realistic oceanic depth, atmospheric limb glow,
 *     orbital rings (SSO 97.6°, ISS 51.6°), and animated glowing satellite markers
 *   - Vertically centered, fully responsive (stacks on mobile)
 * - Below Hero Section:
 *   - Four compact metric cards representing the 4 integrated domains with live project metrics
 */
export default function SpaceMissionHero({
  mission = {},
  analysisResults = {},
  analysisStatus = {},
  onRunSimulation,
  loading = false,
}) {
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const handleSoundToggle = () => {
    const nextState = toggleSound();
    setSoundOn(nextState);
  };

  const scrollToSection = (id) => {
    playClick();
    const elem = document.getElementById(id);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Extract authentic domain metrics from analysisResults
  const debris = analysisResults?.debris || {};
  const weather = analysisResults?.weather || {};
  const feasibility = analysisResults?.feasibility || {};
  const coverage = analysisResults?.coverage || {};

  const debrisDetails = debris?.details || {};
  const weatherDetails = weather?.details || {};
  const feasibilityDetails = feasibility?.details || {};
  const coverageDetails = coverage?.details || {};

  // 1. Orbital Debris Metrics
  const debrisRisk = debris?.risk_level || 'LOW RISK';
  const debrisCount = debris?.objects_analyzed || '28,450+';
  const debrisSeparation = debrisDetails?.encounters?.[0]?.minimum_separation_km != null
    ? `${Number(debrisDetails.encounters[0].minimum_separation_km).toFixed(1)} km`
    : '158.1 km';

  // 2. Space Weather Metrics
  const weatherKp = weather?.kp_index != null ? Number(weather.kp_index).toFixed(1) : '2.3';
  const weatherWind = weatherDetails?.solar_wind_speed_kms != null ? `${weatherDetails.solar_wind_speed_kms} km/s` : '473 km/s';
  const weatherStatus = weather?.geomagnetic_storm ? 'STORM ALERT' : 'G0 / NOMINAL';

  // 3. Mission Feasibility Metrics
  const feasibilityStatus = feasibility?.feasible ? 'FEASIBLE' : 'NOMINAL EVAL';
  const feasibilityCost = feasibility?.estimated_cost_m != null ? `$${feasibility.estimated_cost_m}M` : '$38.5M';
  const feasibilityVehicle = feasibility?.launch_vehicle || 'PSLV / SSO';

  // 4. Satellite Coverage Metrics
  const coveragePercent = coverage?.coverage_percent != null ? `${Number(coverage.coverage_percent).toFixed(1)}%` : '88.4%';
  const coverageRevisit = coverageDetails?.mean_revisit_hours != null
    ? `${coverageDetails.mean_revisit_hours} hrs`
    : '14.2 hrs';
  const coverageTarget = mission?.target?.area || 'Tamil Nadu (LEO)';

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-cyan-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      {/* Background Holographic Atmospheric Glows */}
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-36 left-1/3 w-[400px] h-[400px] bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Subtle Aerospace Coordinate Grid */}
      <div
        className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #00f2fe 1px, transparent 1px), linear-gradient(to bottom, #00f2fe 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_12px_#00f2fe]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            AMDSF C2 // AUTONOMOUS MULTI-DOMAIN FLIGHT OPERATIONS
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 font-bold">
            SYS-OPERATIONAL
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSoundToggle}
            title={soundOn ? 'Mute Mission Audio FX' : 'Enable Space Audio FX'}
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
        {/* LEFT COLUMN: 45% Width (5.4 / 12) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-[11px] font-mono font-bold text-cyan-300 tracking-wider">
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>DECISION SUPPORT FRAMEWORK</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500">
                AMDSF
              </span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              Agentic Multi-Domain Space Mission Decision Support Framework
            </h2>
          </div>

          {/* Subtitle Highlighting the Four Integrated Domains */}
          <div className="space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
              FOUR INTEGRATED AEROSPACE DOMAINS:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-md bg-rose-950/60 border border-rose-500/30 text-rose-300 text-[11px] font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-3 h-3 text-rose-400" />
                <span>Orbital Debris</span>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-amber-950/60 border border-amber-500/30 text-amber-300 text-[11px] font-bold flex items-center gap-1.5">
                <SunMedium className="w-3 h-3 text-amber-400" />
                <span>Space Weather</span>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-purple-950/60 border border-purple-500/30 text-purple-300 text-[11px] font-bold flex items-center gap-1.5">
                <Rocket className="w-3 h-3 text-purple-400" />
                <span>Mission Feasibility</span>
              </span>
              <span className="px-2.5 py-1 rounded-md bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold flex items-center gap-1.5">
                <Satellite className="w-3 h-3 text-cyan-400" />
                <span>Satellite Coverage</span>
              </span>
            </div>
          </div>

          {/* Short Project Description */}
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            AMDSF orchestrates an autonomous multi-agent swarm across SGP4 ephemeris propagation, CelesTrak orbital conjunction screening, NOAA SWPC solar telemetry, and probabilistic NGBoost decision arbitration to evaluate mission safety in real time.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => scrollToSection('central-visualization-anchor')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(0,242,254,0.35)] transition cursor-pointer"
            >
              <span>Explore Mission Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('agent-system-topology-anchor')}
              className="px-4 py-2.5 rounded-xl bg-black/60 hover:bg-white/10 border border-white/20 hover:border-cyan-500/50 text-slate-200 hover:text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>View Architecture</span>
            </button>

            {onRunSimulation && (
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  playClick();
                  onRunSimulation();
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-700 hover:from-indigo-500 hover:to-blue-600 text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Evaluating...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run Swarm</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width (6.6 / 12) - INTERACTIVE 3D EARTH GLOBE */}
        <div className="lg:col-span-7 w-full flex items-center justify-center">
          <HeroGlobe3D mission={mission} />
        </div>
      </div>

      {/* 3. BELOW THE HERO SECTION: FOUR COMPACT DOMAIN METRIC CARDS */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            AUTONOMOUS DOMAIN INTELLIGENCE METRIC TELEMETRY
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            CLICK ANY DOMAIN CARD TO DRILL DOWN
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Orbital Debris Assessment */}
          <Link
            to="/debris"
            onClick={playClick}
            className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] hover:border-rose-500/50 hover:bg-rose-950/15 transition group flex flex-col justify-between space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-400 font-mono text-xs font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span className="uppercase text-[10px] tracking-wider">Orbital Debris</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                debrisRisk.includes('HIGH') ? 'bg-rose-950 text-rose-300 border border-rose-500/40' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
              }`}>
                {debrisRisk}
              </span>
            </div>

            <div>
              <div className="text-lg font-bold text-white font-mono group-hover:text-rose-300 transition">
                {debrisCount} <span className="text-xs font-normal text-slate-400">Tracked</span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Lead Miss: <span className="text-rose-300 font-bold">{debrisSeparation}</span> • CelesTrak SGP4
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-rose-400/90 pt-1 border-t border-white/[0.05]">
              <span>Inspect Debris Shell</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 2: Space Weather Status */}
          <Link
            to="/weather"
            onClick={playClick}
            className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] hover:border-amber-500/50 hover:bg-amber-950/15 transition group flex flex-col justify-between space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold">
                <SunMedium className="w-4 h-4" />
                <span className="uppercase text-[10px] tracking-wider">Space Weather</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                weatherStatus.includes('ALERT') ? 'bg-rose-950 text-rose-300 border border-rose-500/40' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
              }`}>
                {weatherStatus}
              </span>
            </div>

            <div>
              <div className="text-lg font-bold text-white font-mono group-hover:text-amber-300 transition">
                Kp {weatherKp} <span className="text-xs font-normal text-slate-400">Planetary Index</span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Solar Wind: <span className="text-amber-300 font-bold">{weatherWind}</span> • NOAA SWPC
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-amber-400/90 pt-1 border-t border-white/[0.05]">
              <span>Inspect Heliophysics</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 3: Mission Feasibility */}
          <Link
            to="/feasibility"
            onClick={playClick}
            className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] hover:border-purple-500/50 hover:bg-purple-950/15 transition group flex flex-col justify-between space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-purple-400 font-mono text-xs font-bold">
                <Rocket className="w-4 h-4" />
                <span className="uppercase text-[10px] tracking-wider">Feasibility</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30">
                {feasibilityStatus}
              </span>
            </div>

            <div>
              <div className="text-lg font-bold text-white font-mono group-hover:text-purple-300 transition">
                {feasibilityCost} <span className="text-xs font-normal text-slate-400">Est. Budget</span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Launch Vehicle: <span className="text-purple-300 font-bold">{feasibilityVehicle}</span> • SSO
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-purple-400/90 pt-1 border-t border-white/[0.05]">
              <span>Inspect Propulsion</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition" />
            </div>
          </Link>

          {/* Card 4: Satellite Coverage */}
          <Link
            to="/coverage"
            onClick={playClick}
            className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] hover:border-cyan-500/50 hover:bg-cyan-950/15 transition group flex flex-col justify-between space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs font-bold">
                <Satellite className="w-4 h-4" />
                <span className="uppercase text-[10px] tracking-wider">Satellite Coverage</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-500/30">
                OPTIMAL
              </span>
            </div>

            <div>
              <div className="text-lg font-bold text-white font-mono group-hover:text-cyan-300 transition">
                {coveragePercent} <span className="text-xs font-normal text-slate-400">Access Score</span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Mean Revisit: <span className="text-cyan-300 font-bold">{coverageRevisit}</span> • {coverageTarget}
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400/90 pt-1 border-t border-white/[0.05]">
              <span>Inspect Ground Track</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
