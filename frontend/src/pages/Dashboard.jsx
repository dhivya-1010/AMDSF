import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Play, RefreshCw, Sliders, ShieldCheck, ChevronDown, ChevronUp, SlidersHorizontal, Cpu, Sparkles } from 'lucide-react';
import { useMission } from '../context/MissionContext';
import DashboardBackground from '../components/DashboardBackground';
import StarfieldCanvas from '../components/StarfieldCanvas';
import SpaceMissionHero from '../components/SpaceMissionHero';
import CentralMissionVisualization from '../components/CentralMissionVisualization';
import AgentSystemTopology from '../components/AgentSystemTopology';
import NgboostRiskPanel from '../components/NgboostRiskPanel';
import ErrorState from '../components/ErrorState';

const DEMO_SAMPLE_MISSION = {
  mission_name: 'ISS Demonstration Observation Mission',
  objective: { type: 'EARTH_OBSERVATION', description: 'Demonstration SGP4 + Debris + Weather + Coverage run' },
  target: {
    country: 'India',
    region: 'Tamil Nadu',
    area: 'Chennai Metropolitan Region',
    latitude: 13.0827,
    longitude: 80.2707,
    coverage_requirement: 75.0,
    coverage_radius_km: 100.0,
  },
  launch: {
    country: 'India',
    site: 'Satish Dhawan Space Centre — Sriharikota',
    launch_site_code: 'SDSC_SHAR',
    vehicle: 'AUTO',
  },
  orbit: {
    type: 'LEO',
    altitude_km: 420.0,
    inclination_deg: 51.64,
    eccentricity: 0.0005,
    norad_id: 25544,
    object_name: 'ISS (ZARYA)',
    propagation_interval_minutes: 90,
    propagation_step_seconds: 60,
    screening_distance_km: 50.0,
  },
  coverage_sensor: {
    sensor_fov_deg: 45.0,
    min_elevation_deg: 10.0,
    observation_duration_hours: 72.0,
    time_step_seconds: 60,
    use_demonstration_sensor: true,
    enable_worldpop_lookup: false,
  },
  mission: {
    duration_days: 365,
    payload_mass_kg: 250.0,
    budget_musd: 50.0,
  },
  constraints: {
    preferred_launch_date: '2026-10-15',
    maximum_acceptable_risk: 'MEDIUM',
    launch_window_flexibility_days: 3,
    data_mode: 'demonstration',
    missing_data_policy: 'CONDITIONAL_GO',
  },
};

export default function Dashboard() {
  const {
    activeMission,
    analysisResults,
    analysisStatus,
    runFullAnalysis,
    loading,
    error,
    backendConnected,
  } = useMission();

  const [activeScenario, setActiveScenario] = useState('swath');
  const [externalSimAction, setExternalSimAction] = useState(null);
  const [showMLPanel, setShowMLPanel] = useState(false);

  const currentMission = activeMission || DEMO_SAMPLE_MISSION;
  const results = analysisResults;
  const orchestrator = results?.orchestrator || results?.orchestration || {};
  const recommendation = results?.recommendation || orchestrator?.recommendation || {};
  const decision = recommendation?.decision;

  const decisionBadgeClass =
    decision === 'GO'
      ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
      : decision === 'CONDITIONAL GO'
      ? 'bg-amber-950/80 border-amber-500/40 text-amber-300'
      : 'bg-rose-950/80 border-rose-500/40 text-rose-300';

  const handleHeroRunSimulation = () => {
    runFullAnalysis(currentMission);
  };

  const handleTriggerSimulationAction = (actionKey) => {
    setExternalSimAction(actionKey);
    // Auto-scroll to central simulation display smoothly
    const elem = document.getElementById('central-visualization-anchor');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="relative min-h-screen">
      <DashboardBackground />
      <StarfieldCanvas count={65} opacity={0.4} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-20 relative z-10">
        {/* 1. CINEMATIC ASYMMETRICAL SPLIT HERO EXPERIENCE */}
        <SpaceMissionHero
          mission={currentMission}
          analysisResults={results}
          analysisStatus={analysisStatus}
          onRunSimulation={handleHeroRunSimulation}
          loading={loading}
        />

        {/* 2. FAST ACTION & CONTROL BAR */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-3 border-b border-white/[0.08] gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${backendConnected ? 'bg-cyan-400 animate-pulse' : 'bg-rose-400'}`} />
              <h2 className="text-xl sm:text-2xl font-bold font-display uppercase tracking-wider text-white">
                Live Flight Console
              </h2>
              <span className="px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/30 text-cyan-300 font-mono text-[10px]">
                AMDSF v1.1
              </span>
              {decision && (
                <span className={`px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-bold flex items-center gap-1.5 ${decisionBadgeClass}`}>
                  <ShieldCheck className="w-3 h-3" />
                  <span>{decision}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-1 font-mono">
              Active Orbit Profile:{' '}
              <strong className="text-cyan-300 font-display">{currentMission?.mission_name}</strong>{' '}
              <span className="text-slate-400">[{currentMission?.target?.area || 'LEO'}]</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/planning"
              className="awilix-btn-secondary px-3.5 py-2 text-xs flex items-center gap-2"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Configure Mission</span>
            </Link>

            <button
              onClick={() => runFullAnalysis(currentMission)}
              disabled={loading}
              className="awilix-btn-primary px-4 py-2 text-xs flex items-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Evaluating Swarm...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Rerun Multi-Agent Analysis</span>
                </>
              )}
            </button>

            <Link
              to="/recommendation"
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs font-display uppercase tracking-wider shadow-xl shadow-cyan-500/20 flex items-center gap-2 transition"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Recommendation</span>
            </Link>
          </div>
        </div>

        {error && (
          <ErrorState
            error={error}
            onRetry={currentMission ? () => runFullAnalysis(currentMission) : undefined}
          />
        )}

        {/* 3. 3D INTERACTIVE SATELLITE ORBITAL DISPLAY WITH SIMULATION ACTION DOCK */}
        <div id="central-visualization-anchor">
          <CentralMissionVisualization
            mission={currentMission}
            analysisResults={results}
            analysisStatus={analysisStatus}
            externalAction={externalSimAction}
          />
        </div>

        {/* 4. STREAMLINED MULTI-AGENT SWARM (CLICK TO EXPAND DETAILS) */}
        <div id="agent-system-topology-anchor">
          <AgentSystemTopology
            mission={currentMission}
            analysisResults={results}
            analysisStatus={analysisStatus}
          />
        </div>

        {/* 5. GAMIFIED PROBABILISTIC ML RISK CONTROLLER (COLLAPSIBLE TO PREVENT TEXT CLUTTER) */}
        <div className="rounded-2xl bg-[#040814]/85 border border-white/[0.09] shadow-2xl backdrop-blur-xl overflow-hidden hud-corner-ticks">
          <div
            onClick={() => setShowMLPanel(!showMLPanel)}
            className="p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest font-bold block">
                  PROBABILISTIC ML RISK ENGINE
                </span>
                <h3 className="text-sm sm:text-base font-bold font-display uppercase tracking-wider text-white">
                  NGBoost Cross-Domain Uncertainty & Risk Prediction
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline px-2.5 py-1 rounded bg-[#02050e] border border-white/10 text-[10px] font-mono text-slate-300">
                NATURAL GRADIENT BOOSTING // SGP4 + SWPC
              </span>
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 font-mono text-xs flex items-center gap-1.5"
              >
                <span>{showMLPanel ? 'COLLAPSE ML CONSOLE' : 'EXPAND ML RISK CONSOLE'}</span>
                {showMLPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {showMLPanel && (
            <div className="p-5 border-t border-white/[0.08] animate-in fade-in duration-200">
              <NgboostRiskPanel
                mission={currentMission}
                analysisResults={results}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
