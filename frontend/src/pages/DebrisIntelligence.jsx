import React from 'react';
import { ShieldAlert, Database, RefreshCw, Play } from 'lucide-react';
import { useMission } from '../context/MissionContext';
import MissionContextBar from '../components/MissionContextBar';
import StarfieldCanvas from '../components/StarfieldCanvas';
import BackgroundScene from '../components/BackgroundScene';
import DebrisOrbitalEnvironment from '../components/DebrisOrbitalEnvironment';
import NgboostRiskPanel from '../components/NgboostRiskPanel';
import NoActiveMissionState from '../components/NoActiveMissionState';
import ErrorState from '../components/ErrorState';

export default function DebrisIntelligence() {
  const { activeMission, analysisResults, analysisStatus, runSingleAgent, error } = useMission();

  const currentMission = activeMission;
  const debris = analysisResults?.debris;
  const status = analysisStatus?.debris || 'NOT_RUN';
  const isRunning = status === 'RUNNING';

  return (
    <div className="relative min-h-screen">
      <BackgroundScene scene="debris" overlayGradient="standard" />
      <StarfieldCanvas count={50} opacity={0.35} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 pb-20 relative z-10">
        {!currentMission ? (
          <NoActiveMissionState pageTitle="Orbital Debris Intelligence" />
        ) : (
          <>
            <MissionContextBar mission={currentMission} activePage="debris" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-white/10 gap-3">
              <div>
                <div className="flex items-center gap-2 text-rose-400 font-mono text-xs">
                  <ShieldAlert className="w-4 h-4" />
                  <span className="font-semibold tracking-wider uppercase">SPACE SITUATIONAL AWARENESS (SSA)</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-wide mt-0.5">
                  Orbital Debris Intelligence Agent
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 font-mono text-xs text-slate-300">
                  <Database className="w-3.5 h-3.5 text-rose-400" />
                  {/* <span>Mode: <strong className="text-white">{debris?.data_mode || currentMission?.constraints?.data_mode?.toUpperCase() || 'AUTO'}</strong></span> */}
                </div>

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => runSingleAgent('debris')}
                  className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-mono text-xs font-bold flex items-center justify-center gap-2 shadow-xl shadow-rose-500/25 transition cursor-pointer disabled:opacity-50"
                >
                  {isRunning ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Evaluating Conjunctions...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Run Debris Analysis</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => runSingleAgent('debris', 'demonstration')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-mono text-xs font-bold transition disabled:opacity-50"
                >
                  Run Offline Demo
                </button>
              </div>
            </div>

            {error && <ErrorState error={error} onRetry={() => runSingleAgent('debris')} />}

            <DebrisOrbitalEnvironment
              debris={debris}
              mission={currentMission}
              status={status}
            />

            <NgboostRiskPanel
              mission={currentMission}
              analysisResults={analysisResults}
            />
          </>
        )}
      </div>
    </div>
  );
}
