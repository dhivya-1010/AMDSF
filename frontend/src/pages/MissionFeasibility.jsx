import React from 'react';
import { Wrench, Gauge, RefreshCw, Play } from 'lucide-react';
import { useMission } from '../context/MissionContext';
import MissionContextBar from '../components/MissionContextBar';
import StarfieldCanvas from '../components/StarfieldCanvas';
import BackgroundScene from '../components/BackgroundScene';
import FeasibilityHero from '../components/FeasibilityHero';
import FeasibilityConstraintWheel from '../components/FeasibilityConstraintWheel';
import NoActiveMissionState from '../components/NoActiveMissionState';
import ErrorState from '../components/ErrorState';

export default function MissionFeasibility() {
  const { activeMission, analysisResults, analysisStatus, runSingleAgent, error } = useMission();

  const currentMission = activeMission;
  const feasibility = analysisResults?.feasibility;
  const status = analysisStatus?.feasibility || 'NOT_RUN';
  const isRunning = status === 'RUNNING';

  return (
    <div className="relative min-h-screen">
      <BackgroundScene scene="propulsion" overlayGradient="standard" />
      <StarfieldCanvas count={50} opacity={0.35} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 pb-20 relative z-10">
        {!currentMission ? (
          <NoActiveMissionState pageTitle="Mission Engineering & Economic Viability" />
        ) : (
          <>
            <MissionContextBar mission={currentMission} activePage="feasibility" />

            <FeasibilityHero
              mission={currentMission}
              feasibility={feasibility}
              status={status}
              onRunAnalysis={() => runSingleAgent('feasibility')}
              isRunning={isRunning}
            />

            {error && <ErrorState error={error} onRetry={() => runSingleAgent('feasibility')} />}

            <FeasibilityConstraintWheel
              feasibility={feasibility}
              mission={currentMission}
              status={status}
            />
          </>
        )}
      </div>
    </div>
  );
}
