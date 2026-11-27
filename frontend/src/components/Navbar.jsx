import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Rocket, LayoutDashboard, Sliders, ShieldAlert,
  SunMedium, Wrench, Satellite, Award, Layers,
  Clock, Activity, Radio, Cpu, Volume2, VolumeX
} from 'lucide-react';
import { useMission } from '../context/MissionContext';
import { isSoundEnabled, toggleSound } from '../utils/spaceAudio';

const navItems = [
  {
    name: 'Dashboard',
    shortName: 'Dashboard',
    compactName: 'Dashboard',
    path: '/',
    icon: LayoutDashboard
  },
  {
    name: 'Architecture',
    shortName: 'Architecture',
    compactName: 'Architecture',
    path: '/architecture',
    icon: Layers
  },
  {
    name: 'Mission Planning',
    shortName: 'Planning',
    compactName: 'Planning',
    path: '/planning',
    icon: Sliders
  },
  {
    name: 'Debris Intelligence',
    shortName: 'Debris',
    compactName: 'Debris',
    path: '/debris',
    icon: ShieldAlert
  },
  {
    name: 'Space Weather',
    shortName: 'Weather',
    compactName: 'Weather',
    path: '/weather',
    icon: SunMedium
  },
  {
    name: 'Feasibility',
    shortName: 'Feasibility',
    compactName: 'Feasibility',
    path: '/feasibility',
    icon: Wrench
  },
  {
    name: 'Coverage',
    shortName: 'Coverage',
    compactName: 'Coverage',
    path: '/coverage',
    icon: Satellite
  },
  {
    name: 'Recommendation',
    shortName: 'Recommendation',
    compactName: 'Recom.',
    path: '/recommendation',
    icon: Award
  },
];

export default function Navbar() {
  const { activeMission, backendConnected } = useMission();
  const [utcTime, setUtcTime] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const location = useLocation();

  const handleSoundToggle = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toUTCString().split(' ')[4] + ' UTC');
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 w-full ${scrolled
        ? 'bg-[#030712]/92 backdrop-blur-2xl border-b border-white/[0.08] shadow-2xl shadow-black/80'
        : 'bg-[#030712]/80 backdrop-blur-xl border-b border-white/[0.07]'
      }`}>
      {/* Top Telemetry Ticker Bar */}
      <div className="border-b border-white/[0.06] bg-[#050811]/90 px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between text-xs font-mono text-slate-300">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 text-cyan-400 shrink-0">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00f2fe]" />
            <span className="font-display font-bold tracking-widest text-cyan-300 text-[11px] whitespace-nowrap uppercase">
              AMDSF · SPACE MISSION DECISION SUPPORT
            </span>
          </div>
          <span className="hidden md:inline text-white/20 shrink-0">|</span>
          <Link
            to="/architecture"
            className="hidden md:flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 transition font-mono tracking-wide text-xs group truncate"
          >
            <span className="truncate">DECISION SUPPORT C2 • AUTONOMOUS AGENT NETWORK</span>
            <span className="text-[10px] text-cyan-400 font-mono px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 group-hover:border-cyan-400 shrink-0">
              NASA CLPS SPEC
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="flex items-center gap-1.5 text-slate-200">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-mono font-semibold tracking-wider text-cyan-300 text-xs whitespace-nowrap tabular-nums">{utcTime || '00:00:00 UTC'}</span>
          </div>
          {backendConnected && (
            <>
              <span className="text-white/20">|</span>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981]" />
                <span className="text-emerald-400 font-mono font-bold tracking-wider text-[10px] whitespace-nowrap uppercase px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-500/30">
                  ONLINE
                </span>
              </div>
            </>
          )}
          <span className="text-white/20">|</span>
          <button
            type="button"
            onClick={handleSoundToggle}
            className="flex items-center gap-1.5 text-[10px] text-cyan-300 hover:text-white transition cursor-pointer"
            title={soundOn ? 'Mute Space Audio FX' : 'Enable Space Audio FX'}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5 text-cyan-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            <span className="hidden sm:inline font-bold">{soundOn ? 'AUDIO ON' : 'MUTED'}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Bar - 3-Column CSS Grid Architecture */}
      <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 box-border">
        <div className="navbar-main h-14">

          {/* COLUMN 1: LEFT SECTION - AMDSF Brand Logo & Badge */}
          <div className="navbar-brand">
            <NavLink to="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
              <div className="w-9 h-9 rounded-lg bg-[#070d1b] border border-cyan-500/40 flex items-center justify-center shadow-lg group-hover:border-cyan-400 group-hover:shadow-[0_0_15px_rgba(0,242,254,0.35)] transition shrink-0">
                <Rocket className="w-4.5 h-4.5 text-cyan-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 leading-none">
                  <span className="font-display text-base sm:text-lg font-bold tracking-widest text-white group-hover:text-cyan-300 transition whitespace-nowrap">
                    AMDSF
                  </span>
                  <span className="text-[10px] font-bold font-mono px-1.5 sm:px-2 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-400/30 shrink-0">
                    OPS-01
                  </span>
                </div>
                <p className="text-[9px] text-slate-400 font-mono tracking-[0.16em] mt-1 hidden xl:block uppercase whitespace-nowrap">
                  Space Mission Decision Support & C2
                </p>
              </div>
            </NavLink>
          </div>

          {/* COLUMN 2: CENTER SECTION - Desktop Navigation Links */}
          <nav className="navbar-links">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={item.name}
                  className={({ isActive }) =>
                    `px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-md text-xs 2xl:text-sm font-display uppercase tracking-wider font-semibold transition-all duration-200 flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 ${isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/50 shadow-[0_0_15px_rgba(0,242,254,0.25)] font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                    }`
                  }
                >
                  <Icon className="hidden xl:inline-block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-cyan-400/90 shrink-0" />
                  <span className="nav-label-full">{item.name}</span>
                  <span className="nav-label-short">{item.shortName}</span>
                  <span className="nav-label-compact">{item.compactName}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* COLUMN 3: RIGHT SECTION - Active Mission Badge (Isolated Column, Guaranteed Spacing) */}
          <div className="navbar-mission">
            {activeMission ? (
              <Link
                to="/planning"
                className="flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-lg bg-[#070d1b]/90 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 transition shadow-lg shadow-cyan-950/40 backdrop-blur-md group shrink-0 min-w-fit"
                title={`Active Mission: ${activeMission.mission_id} (${activeMission.mission_name || 'Configured'})`}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping shrink-0 shadow-[0_0_8px_#00f2fe]" />
                <span className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-widest shrink-0 hidden sm:inline">
                  MISSION:
                </span>
                <span className="font-bold text-white tracking-wider font-mono text-xs whitespace-nowrap shrink-0">
                  {activeMission.mission_id}
                </span>
              </Link>
            ) : (
              <Link
                to="/planning"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070d1b]/70 border border-white/10 hover:border-cyan-500/50 text-slate-300 hover:text-cyan-300 transition text-xs font-mono font-semibold backdrop-blur-md shrink-0 min-w-fit"
              >
                <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="whitespace-nowrap">NO MISSION ACTIVE</span>
              </Link>
            )}
          </div>

        </div>

        {/* Mobile & Tablet Sub-Navigation Strip (Smooth Horizontal Scroll) */}
        <div className="lg:hidden flex items-center overflow-x-auto py-2 gap-2 border-t border-white/[0.08] scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-xs font-display uppercase tracking-wider font-semibold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${isActive
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 font-bold shadow-[0_0_10px_rgba(0,242,254,0.25)]'
                    : 'text-slate-300 hover:text-white bg-[#070d1b]/80 border border-white/10'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 text-cyan-400" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </div>

      </div>
    </header>
  );
}
