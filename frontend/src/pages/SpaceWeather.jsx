import React from 'react';
import { SunMedium, Database, RefreshCw, Play } from 'lucide-react';
import { useMission } from '../context/MissionContext';
import MissionContextBar from '../components/MissionContextBar';
import StarfieldCanvas from '../components/StarfieldCanvas';
import BackgroundScene from '../components/BackgroundScene';
import WeatherHero from '../components/WeatherHero';
import SolarWeatherEnvironment from '../components/SolarWeatherEnvironment';
import NoActiveMissionState from '../components/NoActiveMissionState';
import ErrorState from '../components/ErrorState';

export default function SpaceWeather() {
  const { activeMission, analysisResults, analysisStatus, runSingleAgent, error } = useMission();

  const currentMission = activeMission;
  const weather = analysisResults?.weather;
  const status = analysisStatus?.weather || 'NOT_RUN';
  const isRunning = status === 'RUNNING';

  return (
    <div className="relative min-h-screen">
      <BackgroundScene scene="sun" overlayGradient="standard" />
      <StarfieldCanvas count={50} opacity={0.35} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 pb-20 relative z-10">
        {!currentMission ? (
          <NoActiveMissionState pageTitle="Space Weather Intelligence" />
        ) : (
          <>
            <MissionContextBar mission={currentMission} activePage="weather" />

            <WeatherHero
              mission={currentMission}
              weather={weather}
              status={status}
              onRunAnalysis={() => runSingleAgent('weather')}
              onRunDemo={() => runSingleAgent('weather', 'demonstration')}
              isRunning={isRunning}
            />

            {error && <ErrorState error={error} onRetry={() => runSingleAgent('weather')} />}

            <SolarWeatherEnvironment
              weather={weather}
              mission={currentMission}
              status={status}
            />
          </>
        )}
      </div>
    </div>
  );
}
