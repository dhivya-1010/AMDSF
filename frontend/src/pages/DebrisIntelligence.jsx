import React from 'react';
import { ShieldAlert, Database, RefreshCw, Play } from 'lucide-react';
import { useMission } from '../context/MissionContext';
import MissionContextBar from '../components/MissionContextBar';
import StarfieldCanvas from '../components/StarfieldCanvas';
import BackgroundScene from '../components/BackgroundScene';
import DebrisHero from '../components/DebrisHero';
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

            <DebrisHero
              mission={currentMission}
              debris={debris}
              status={status}
              onRunAnalysis={() => runSingleAgent('debris')}
              onRunDemo={() => runSingleAgent('debris', 'demonstration')}
              isRunning={isRunning}
            />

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
