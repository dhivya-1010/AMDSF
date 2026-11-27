import React from 'react';
import {
  Rocket,
  Compass,
  Target,
  Gauge,
  Calendar,
  Sparkles,
  CheckCircle2,
  Play,
  RefreshCw,
  Globe,
  Sliders,
  ExternalLink
} from 'lucide-react';

export default function MissionSpecificationPanel({
  form,
  setForm,
  loading,
  onLaunchAnalysis
}) {
  const altKm = Number(form.orbit_altitude) || 550;
  const incDeg = Number(form.orbit_inclination) || 97.6;
  const rEarth = 6371;
  const rOrbit = rEarth + altKm;
  const mu = 398600;
  const velocityKms = Math.sqrt(mu / rOrbit).toFixed(2);
  const periodMin = ((2 * Math.PI * Math.sqrt(Math.pow(rOrbit, 3) / mu)) / 60).toFixed(1);
  const swathKm = (altKm * 1.85).toFixed(0);

  const presets = [
    {
      label: 'ISRO RISAT / Cartosat (SSO 550 km)',
      desc: 'Sun-Synchronous 97.6° • Chennai Target • SDSC Launch',
      apply: () => {
        setForm((prev) => ({
          ...prev,
          mission_name: 'RISAT Earth Observation SSO',
          objective_type: 'EARTH_OBSERVATION',
          orbit_altitude: 550,
          orbit_inclination: 97.6,
          orbit_type: 'SSO',
          target_area: 'Chennai Metropolitan Region',
          target_country: 'India',
          target_lat: 13.0827,
          target_lng: 80.2707,
          launch_site: 'Satish Dhawan Space Centre (SDSC SHAR)',
          launch_site_code: 'SDSC_SHAR',
          launch_country: 'India',
          launch_vehicle: 'AeroSpace Small-Lift I (PSLV-Class)',
          payload_mass: 250,
        }));
      },
    },
    {
      label: 'ISS Cargo & Crew Staging (LEO 410 km)',
      desc: 'Inclination 51.6° • Cape Canaveral SLC-40 • 450 kg',
      apply: () => {
        setForm((prev) => ({
          ...prev,
          mission_name: 'Commercial Resupply LEO Corridor',
          objective_type: 'COMMUNICATION',
          orbit_altitude: 410,
          orbit_inclination: 51.6,
          orbit_type: 'LEO',
          target_area: 'Cape Launch Sector',
          target_country: 'United States',
          target_lat: 28.3922,
          target_lng: -80.6077,
          launch_site: 'Cape Canaveral Space Force Station (SLC-40)',
          launch_site_code: 'CCAFS',
          launch_country: 'United States',
          launch_vehicle: 'AeroSpace Medium-Lift IV (GSLV/Falcon-Class)',
          payload_mass: 450,
        }));
      },
    },
    {
      label: 'Polar Weather Constellation (705 km)',
      desc: 'Polar Orbit 98.2° • Global Revisit • Vandenberg',
      apply: () => {
        setForm((prev) => ({
          ...prev,
          mission_name: 'Polar Environmental Monitor',
          objective_type: 'EARTH_OBSERVATION',
          orbit_altitude: 705,
          orbit_inclination: 98.2,
          orbit_type: 'POLAR',
          target_area: 'Aerospace Valley Basin',
          target_country: 'France',
          target_lat: 43.6047,
          target_lng: 1.4442,
          launch_site: 'Vandenberg Space Force Base (SLC-4E)',
          launch_site_code: 'VANDENBERG',
          launch_country: 'United States',
          launch_vehicle: 'AeroSpace Medium-Lift IV (GSLV/Falcon-Class)',
          payload_mass: 320,
        }));
      },
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Curated Mission Scenario Presets */}
      <div className="bg-[#0c121e]/95 border border-slate-700/60 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl hud-corner-ticks">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs font-mono mb-3">
          <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Curated Mission Presets
          </span>
          <span className="text-[10px] text-cyan-300">1-Click Fast Configuration</span>
        </div>

        <div className="space-y-2">
          {presets.map((p, idx) => (
            <div
              key={idx}
              onClick={p.apply}
              className="p-3 rounded-xl bg-[#090e18]/85 border border-white/10 hover:border-cyan-500/50 hover:bg-[#0c1626] transition cursor-pointer group"
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold text-slate-200 group-hover:text-cyan-300 transition">
                  {p.label}
                </span>
                <span className="text-[9px] px-2 py-0.5 rounded bg-cyan-950/70 text-cyan-400 border border-cyan-500/30 font-bold uppercase">
                  Load
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono mt-1">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Live Mathematical & Telemetry Dossier */}
      <div className="bg-[#0c121e]/95 border border-slate-700/60 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl hud-corner-ticks">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs font-mono mb-3">
          <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-indigo-400" />
            Live Keplerian State Vector
          </span>
          <span className="text-[10px] text-emerald-400 font-bold uppercase">DETERMINISTIC</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 font-mono text-xs mb-3">
          <div className="p-2.5 rounded-lg bg-black/60 border border-white/10">
            <span className="text-[9px] text-slate-400 block uppercase">Orbital Velocity</span>
            <span className="text-sm font-bold text-cyan-300">{velocityKms} km/s</span>
          </div>
          <div className="p-2.5 rounded-lg bg-black/60 border border-white/10">
            <span className="text-[9px] text-slate-400 block uppercase">Orbital Period</span>
            <span className="text-sm font-bold text-emerald-300">{periodMin} min</span>
          </div>
          <div className="p-2.5 rounded-lg bg-black/60 border border-white/10">
            <span className="text-[9px] text-slate-400 block uppercase">Semi-Major Axis (a)</span>
            <span className="text-sm font-bold text-white">{rOrbit} km</span>
          </div>
          <div className="p-2.5 rounded-lg bg-black/60 border border-white/10">
            <span className="text-[9px] text-slate-400 block uppercase">Swath Footprint</span>
            <span className="text-sm font-bold text-amber-300">{swathKm} km</span>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-white/10 font-mono text-xs">
          <div className="flex items-center justify-between text-slate-300 text-[11px]">
            <span className="text-slate-400">Target Coordinates:</span>
            <span className="text-cyan-300 font-bold">
              {Number(form.target_lat).toFixed(2)}°N, {Number(form.target_lng).toFixed(2)}°E
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300 text-[11px]">
            <span className="text-slate-400">Sensor Field of View:</span>
            <span className="text-white font-bold">{form.sensor_fov_deg}° conical</span>
          </div>
          <div className="flex items-center justify-between text-slate-300 text-[11px]">
            <span className="text-slate-400">Launch Provider:</span>
            <span className="text-purple-300 font-bold truncate max-w-[190px]">
              {form.launch_vehicle}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300 text-[11px]">
            <span className="text-slate-400">Data Pipeline Mode:</span>
            <span className="text-emerald-400 font-bold uppercase">{form.data_mode}</span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10">
          <button
            onClick={onLaunchAnalysis}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-mono text-xs font-bold flex items-center justify-center gap-2 shadow-xl shadow-cyan-500/30 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
                <span>Evaluating Multi-Agent Swarm...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current text-black" />
                <span>Execute Multi-Agent Analysis Pipeline</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
