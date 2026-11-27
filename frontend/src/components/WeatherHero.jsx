import React, { useState } from 'react';
import {
  SunMedium,
  Play,
  RefreshCw,
  Zap,
  Flame,
  Volume2,
  VolumeX,
  Radio,
  Activity,
  ArrowRight
} from 'lucide-react';
import SunSolarStormSimulator from './SunSolarStormSimulator';
import { isSoundEnabled, toggleSound, playClick } from '../utils/spaceAudio';

export default function WeatherHero({
  mission = {},
  weather = {},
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

  const details = weather?.details || {};
  const kp = weather?.kp_index != null ? Number(weather.kp_index).toFixed(1) : '2.3';
  const flux = details.solar_flux_f107 != null ? `${Number(details.solar_flux_f107).toFixed(0)} sfu` : '132 sfu';
  const windSpeed = details.solar_wind_speed_kms != null ? `${Number(details.solar_wind_speed_kms).toFixed(0)} km/s` : '473 km/s';
  const bz = details.solar_wind_bz_gsm != null ? `${Number(details.solar_wind_bz_gsm) > 0 ? '+' : ''}${Number(details.solar_wind_bz_gsm).toFixed(1)} nT` : '+1.0 nT';

  const rScale = details.noaa_scales?.R?.Scale ?? '0';
  const sScale = details.noaa_scales?.S?.Scale ?? '0';
  const gScale = details.noaa_scales?.G?.Scale ?? '0';

  return (
    <div className="relative w-full rounded-3xl bg-gradient-to-b from-[#050b1c]/95 via-[#030713]/92 to-[#010309]/95 border border-amber-500/25 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl overflow-hidden hud-corner-ticks mb-6 space-y-8">
      {/* Background Radial Glow Elements */}
      <div className="absolute -top-36 -left-36 w-[450px] h-[450px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[500px] h-[500px] bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP OPERATIONAL STATUS & AUDIO BAR */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_12px_#f59e0b]" />
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-amber-300">
            HELIOPHYSICS & SOLAR DYNAMICS // NOAA SWPC INGESTION
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/30 text-[10px] font-mono text-amber-300 font-bold">
            FEEDS LIVE
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSoundToggle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono transition cursor-pointer ${
              soundOn
                ? 'bg-amber-950/80 text-amber-300 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                : 'bg-[#070d1b] text-slate-400 border-white/10 hover:text-white'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5 text-amber-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? 'AUDIO ACTIVE' : 'AUDIO MUTED'}</span>
          </button>
        </div>
      </div>

      {/* 2. ASYMMETRICAL SPLIT HERO: LEFT (45%) & RIGHT (55%) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* LEFT COLUMN: 45% Width */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/60 border border-amber-500/30 text-[11px] font-mono font-bold text-amber-300 tracking-wider">
              <SunMedium className="w-3 h-3 text-amber-400" />
              <span>HELIOPHYSICS MONITORING</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display tracking-tight text-white leading-[1.1] uppercase">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-300 to-yellow-500">
                Space Weather
              </span>
            </h1>

            <h2 className="text-base sm:text-lg font-bold font-display uppercase tracking-wider text-slate-200 leading-snug">
              Solar Storms & Planetary Magnetosphere Agent
            </h2>
          </div>

          {/* Subtitle Highlighting Domain Parameters */}
          <div className="space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
              INGESTION FEEDS & SCALES:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                NOAA SWPC Real-Time
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                NASA DONKI Heliophysics
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-slate-300 text-[11px] font-bold">
                SDO AIA 193Å / 171Å
              </span>
              <span className="px-2.5 py-1 rounded-md bg-amber-950/60 border border-amber-500/40 text-amber-300 text-[11px] font-bold">
                G/S/R Storm Scales
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            Continuous heliophysics surveillance ingesting solar coronal eruptions, coronal mass ejections (CMEs), solar wind plasma inflow, and geomagnetic $B_z$ magnetic reconnection. Evaluates thermospheric expansion, satellite orbit decay, and safe-mode defense postures.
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
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.35)] transition cursor-pointer disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Ingesting Feeds...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Run Weather Analysis</span>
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
              className="px-4 py-2.5 rounded-xl bg-black/60 hover:bg-white/10 border border-white/20 hover:border-amber-500/50 text-slate-200 hover:text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <span>Run Offline Demo</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: 55% Width - 3D INTERACTIVE SUN SOLAR STORM SIMULATOR */}
        <div className="lg:col-span-7 w-full flex items-center justify-center">
          <SunSolarStormSimulator weatherData={weather} />
        </div>
      </div>

      {/* 3. BELOW THE HERO SECTION: FOUR COMPACT WEATHER METRIC CARDS */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            NOAA SPACE WEATHER OBSERVATIONAL TELEMETRY
          </span>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            SWPC REAL-TIME BUFFER
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Planetary Kp Index</span>
            <div className="text-lg font-bold text-white font-mono">Kp {kp}</div>
            <p className="text-[11px] text-slate-400 font-mono">Quiet to Unsettled</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">10.7cm Solar Flux</span>
            <div className="text-lg font-bold text-amber-300 font-mono">{flux}</div>
            <p className="text-[11px] text-slate-400 font-mono">Thermospheric Drag</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">Solar Wind Speed</span>
            <div className="text-lg font-bold text-orange-300 font-mono">{windSpeed}</div>
            <p className="text-[11px] text-slate-400 font-mono">IMF Bz: {bz}</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/50 border border-white/[0.09] space-y-2">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold">NOAA Scales</span>
            <div className="text-lg font-bold text-emerald-400 font-mono">G{gScale} • S{sScale} • R{rScale}</div>
            <p className="text-[11px] text-slate-400 font-mono">Storm / Radiation / Blackout</p>
          </div>
        </div>
      </div>
    </div>
  );
}
