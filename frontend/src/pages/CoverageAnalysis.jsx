import React from 'react';
import { Satellite, Database, RefreshCw, Play } from 'lucide-react';
import { useMission } from '../context/MissionContext';
import MissionContextBar from '../components/MissionContextBar';
import StarfieldCanvas from '../components/StarfieldCanvas';
import BackgroundScene from '../components/BackgroundScene';
import CoverageHero from '../components/CoverageHero';
import CoverageMapVisualization from '../components/CoverageMapVisualization';
import NoActiveMissionState from '../components/NoActiveMissionState';
import ErrorState from '../components/ErrorState';

export default function CoverageAnalysis() {
  const { activeMission, analysisResults, analysisStatus, runSingleAgent, error } = useMission();

  const currentMission = activeMission;
  const coverage = analysisResults?.coverage;
  const mapData = analysisResults?.map_data || analysisResults?.orchestrator?.map_data;
  const status = analysisStatus?.coverage || 'NOT_RUN';
  const isRunning = status === 'RUNNING';

  return (
    <div className="relative min-h-screen">
      <BackgroundScene scene="coverage" overlayGradient="standard" />
      <StarfieldCanvas count={50} opacity={0.35} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 pb-20 relative z-10">
        {!currentMission ? (
          <NoActiveMissionState pageTitle="Orbital Coverage Intelligence" />
        ) : (
          <>
            <MissionContextBar mission={currentMission} activePage="coverage" />

            <CoverageHero
              mission={currentMission}
              coverage={coverage}
              mapData={mapData}
              status={status}
              onRunAnalysis={() => runSingleAgent('coverage')}
              onRunDemo={() => runSingleAgent('coverage', 'demonstration')}
              isRunning={isRunning}
            />

            {error && <ErrorState error={error} onRetry={() => runSingleAgent('coverage')} />}

            <CoverageMapVisualization
              coverage={coverage}
              mission={currentMission}
              mapData={mapData}
              status={status}
            />
          </>
        )}
      </div>
    </div>
  );
}
