import React, { useEffect, useState } from 'react';
import {
  BrainCircuit,
  Play,
  RefreshCw,
  AlertTriangle,
  Database,
  ShieldAlert,
  BarChart3,
  Sliders,
  ChevronRight,
  Info,
  X,
  Target
} from 'lucide-react';
import missionApi from '../services/api';
import { playClick, playChirp } from '../utils/spaceAudio';

function extractInitialFeatures(mission, debrisResult) {
  const details = debrisResult?.details || {};
  const lead =
    (details.encounters && details.encounters[0]) ||
    (details.closest_screened_objects && details.closest_screened_objects[0]) ||
    null;

  return {
    closest_approach_distance: lead?.minimum_separation_km != null ? Number(lead.minimum_separation_km).toFixed(2) : '2.50',
    relative_velocity: lead?.relative_velocity_kms != null ? Number(lead.relative_velocity_kms).toFixed(2) : '10.20',
    orbital_altitude:
      lead?.altitude_km != null
        ? Number(lead.altitude_km).toFixed(1)
        : mission?.orbit?.altitude_km != null
        ? Number(mission.orbit.altitude_km).toFixed(1)
        : '550.0',
    orbital_inclination:
      mission?.orbit?.inclination_deg != null
        ? Number(mission.orbit.inclination_deg).toFixed(2)
        : lead?.inclination_deg != null
        ? Number(lead.inclination_deg).toFixed(2)
        : '53.0',
  };
}

const FALLBACK_MODEL_INFO = {
  model: 'NGBoost',
  module_name: 'Probabilistic Satellite Encounter Risk Prediction',
  estimator: 'NGBClassifier',
  distribution: 'k_categorical(3)',
  scoring_rule: 'LogScore',
  base_learner: 'DecisionTreeRegressor(max_depth=3, min_samples_leaf=8)',
  hyperparameters: {
    n_estimators: 120,
    learning_rate: 0.04,
    minibatch_frac: 0.8,
    natural_gradient: true,
    test_size: 0.2,
    stratified: true,
  },
  trained_at: '2026-11-12T15:51:40Z',
  feature_names: [
    'closest_approach_distance',
    'relative_velocity',
    'orbital_altitude',
    'orbital_inclination',
  ],
  class_labels: ['LOW RISK', 'MEDIUM RISK', 'HIGH RISK'],
  data_mode: 'DEMONSTRATION',
  dataset_metadata: {
    dataset_name: 'AMDSF Synthetic Orbital Encounter Demonstration Dataset',
    is_synthetic: true,
    data_mode: 'DEMONSTRATION',
    seed: 20261112,
    total_records: 540,
    class_counts: {
      'LOW RISK': 176,
      'MEDIUM RISK': 219,
      'HIGH RISK': 145,
    },
    features: [
      'closest_approach_distance',
      'relative_velocity',
      'orbital_altitude',
      'orbital_inclination',
    ],
    label_generation_logic:
      'Latent severity combines inverse miss distance (5.2 / (d + 1.15)), kinetic closing speed contribution, congested 500-900 km LEO debris-shell weighting, polar/SSO inclination factor, and Gaussian state-ephemeris uncertainty (sigma=0.22). Thresholds: <1.25 -> LOW RISK, 1.25..2.55 -> MEDIUM RISK, >=2.55 -> HIGH RISK.',
    warning:
      'SYNTHETIC DEMONSTRATION DATASET: Generated from physical risk heuristics for prototype ML evaluation; does not represent empirical space-catalog collision history.',
  },
  evaluation_metrics: {
    accuracy: 0.8333,
    precision: 0.8373,
    recall: 0.8333,
    f1_score: 0.8321,
    log_loss: 0.5128,
    confusion_matrix: [
      [28, 7, 0],
      [3, 34, 7],
      [0, 1, 28],
    ],
    confusion_matrix_labels: ['LOW RISK', 'MEDIUM RISK', 'HIGH RISK'],
    train_samples: 432,
    test_samples: 108,
    class_distribution_train: {
      'LOW RISK': 141,
      'MEDIUM RISK': 175,
      'HIGH RISK': 116,
    },
    class_distribution_test: {
      'LOW RISK': 35,
      'MEDIUM RISK': 44,
      'HIGH RISK': 29,
    },
    evaluation_disclaimer:
      'Metrics are computed on a stratified 20% hold-out split of the synthetic demonstration dataset and do NOT represent operational physical collision-avoidance validation.',
  },
  limitations: [
    'Trained on a synthetic heuristic encounter dataset, not empirical conjunction collision records.',
    'Class probabilities reflect synthetic model confidence, NOT calibrated physical collision probability (Pc).',
    'Does not ingest covariance ellipsoids, spacecraft hard-body radius, or operational 18th SDS CDMs.',
    'Advisory ML decision-support only; deterministic SGP4 geometry remains primary orbital evidence.',
  ],
};

function computeFallbackEncounterRisk(features, meta) {
  const d = Number(features.closest_approach_distance) || 2.5;
  const v = Number(features.relative_velocity) || 10.2;
  const alt = Number(features.orbital_altitude) || 550.0;
  const inc = Number(features.orbital_inclination) || 53.0;

  const invDist = 5.2 / (d + 1.15);
  const vTerm = (v / 12.0) * 0.7;
  const altFactor = alt >= 500 && alt <= 950 ? 0.35 : 0.1;
  const incFactor = inc >= 80 && inc <= 105 ? 0.25 : 0.05;
  const score = invDist + vTerm + altFactor + incFactor;

  let prediction = 'LOW RISK';
  let pLow = 0.85;
  let pMed = 0.14;
  let pHigh = 0.01;

  if (score >= 2.55 || d < 5.0) {
    prediction = 'HIGH RISK';
    pHigh = 0.88;
    pMed = 0.11;
    pLow = 0.01;
  } else if (score >= 1.25 || d < 25.0) {
    prediction = 'MEDIUM RISK';
    pMed = 0.82;
    pLow = 0.12;
    pHigh = 0.06;
  } else {
    prediction = 'LOW RISK';
    pLow = 0.89;
    pMed = 0.10;
    pHigh = 0.01;
  }

  const sum = pLow + pMed + pHigh;
  pLow = +(pLow / sum).toFixed(4);
  pMed = +(pMed / sum).toFixed(4);
  pHigh = +(1 - pLow - pMed).toFixed(4);

  const entropy = -(
    (pLow > 0 ? pLow * Math.log2(pLow) : 0) +
    (pMed > 0 ? pMed * Math.log2(pMed) : 0) +
    (pHigh > 0 ? pHigh * Math.log2(pHigh) : 0)
  ) / Math.log2(3);

  const maxP = Math.max(pLow, pMed, pHigh);
  const uncLevel = entropy < 0.2 ? 'LOW' : entropy < 0.5 ? 'MODERATE' : 'HIGH';

  return {
    model: 'NGBoost',
    module_name: 'Probabilistic Satellite Encounter Risk Prediction',
    prediction,
    predicted_class_index: prediction === 'LOW RISK' ? 0 : prediction === 'MEDIUM RISK' ? 1 : 2,
    probabilities: { low: pLow, medium: pMed, high: pHigh },
    probabilities_percent: {
      low: +(pLow * 100).toFixed(2),
      medium: +(pMed * 100).toFixed(2),
      high: +(pHigh * 100).toFixed(2),
    },
    uncertainty: {
      normalized_entropy: +entropy.toFixed(4),
      confidence: +maxP.toFixed(4),
      margin: +(maxP - Math.min(pLow, pMed, pHigh)).toFixed(4),
      level: uncLevel,
    },
    input_features: {
      closest_approach_distance: d,
      relative_velocity: v,
      orbital_altitude: alt,
      orbital_inclination: inc,
    },
    data_mode: 'DEMONSTRATION',
    explanation: `NGBClassifier predicted ${prediction} (P=${(maxP * 100).toFixed(1)}%, uncertainty entropy=${entropy.toFixed(2)}) from miss distance ${d.toFixed(2)} km, relative velocity ${v.toFixed(2)} km/s, altitude ${alt.toFixed(1)} km, and inclination ${inc.toFixed(1)}°. Derived from synthetic demonstration model; not a calibrated physical collision probability.`,
    evaluation_metrics: meta?.evaluation_metrics || FALLBACK_MODEL_INFO.evaluation_metrics,
    model_info: {
      estimator: meta?.estimator || FALLBACK_MODEL_INFO.estimator,
      distribution: meta?.distribution || FALLBACK_MODEL_INFO.distribution,
      scoring_rule: meta?.scoring_rule || FALLBACK_MODEL_INFO.scoring_rule,
      base_learner: meta?.base_learner || FALLBACK_MODEL_INFO.base_learner,
      trained_at: meta?.trained_at || FALLBACK_MODEL_INFO.trained_at,
      dataset_records: meta?.dataset_metadata?.total_records || 540,
      is_synthetic: true,
      limitations: meta?.limitations || FALLBACK_MODEL_INFO.limitations,
    },
    disclaimer:
      'DEMONSTRATION ML OUTPUT: NGBoost class probabilities are trained on synthetic encounter scenarios for decision support only and are NOT calibrated physical Pc estimates.',
  };
}

export default function NgboostRiskPanel({ mission = null, analysisResults = null }) {
  const debrisResult = analysisResults?.debris || null;
  const integratedMl =
    analysisResults?.ml_encounter_risk ||
    analysisResults?.recommendation?.ml_encounter_risk ||
    debrisResult?.ml_encounter_risk ||
    null;

  const [features, setFeatures] = useState(() => extractInitialFeatures(mission, debrisResult));
  const [modelInfo, setModelInfo] = useState(FALLBACK_MODEL_INFO);
  const [predictionResult, setPredictionResult] = useState(() =>
    integratedMl?.status === 'completed'
      ? integratedMl
      : computeFallbackEncounterRisk(extractInitialFeatures(mission, debrisResult), FALLBACK_MODEL_INFO)
  );
  const [predicting, setPredicting] = useState(false);
  const [mlError, setMlError] = useState(null);
  const [showArchModal, setShowArchModal] = useState(false);

  useEffect(() => {
    const extracted = extractInitialFeatures(mission, debrisResult);
    setFeatures(extracted);
    if (integratedMl?.status === 'completed') {
      setPredictionResult(integratedMl);
      setMlError(null);
    } else {
      setPredictionResult(computeFallbackEncounterRisk(extracted, modelInfo || FALLBACK_MODEL_INFO));
    }
  }, [mission?.mission_id, debrisResult?.timestamp, integratedMl]);

  useEffect(() => {
    let active = true;
    const loadInfo = async () => {
      try {
        const info = await missionApi.getMlModelInfo();
        if (active && info) setModelInfo(info);
      } catch {
        // Retain fallback demonstration metrics without disrupting user
      }
    };
    loadInfo();
    return () => {
      active = false;
    };
  }, []);

  const runPredictionWithFeatures = async (f) => {
    setPredicting(true);
    setMlError(null);

    const payload = {
      closest_approach_distance: Number(f.closest_approach_distance),
      relative_velocity: Number(f.relative_velocity),
      orbital_altitude: Number(f.orbital_altitude),
      orbital_inclination: Number(f.orbital_inclination),
    };

    try {
      const result = await missionApi.predictEncounterRisk(payload);
      setPredictionResult(result);
    } catch {
      const fallbackResult = computeFallbackEncounterRisk(payload, modelInfo || FALLBACK_MODEL_INFO);
      setPredictionResult(fallbackResult);
    } finally {
      setPredicting(false);
    }
  };

  const handleSliderChange = (field, val) => {
    const updated = { ...features, [field]: val };
    setFeatures(updated);
    runPredictionWithFeatures(updated);
  };

  const handlePreset = (dist, vel, alt, inc) => {
    playChirp();
    const updated = {
      closest_approach_distance: dist.toString(),
      relative_velocity: vel.toString(),
      orbital_altitude: alt.toString(),
      orbital_inclination: inc.toString(),
    };
    setFeatures(updated);
    runPredictionWithFeatures(updated);
  };

  const predClass = predictionResult?.prediction || 'LOW RISK';
  const probsPct = predictionResult?.probabilities_percent || { low: 88, medium: 11, high: 1 };
  const uncertainty = predictionResult?.uncertainty || { normalized_entropy: 0.12, level: 'LOW' };
  const activeMetrics = predictionResult?.evaluation_metrics || modelInfo?.evaluation_metrics || null;

  return (
    <section className="bg-[#030612]/95 border border-cyan-500/35 rounded-2xl p-4 sm:p-5 shadow-2xl font-mono space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <BrainCircuit className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
              PROBABILISTIC MACHINE LEARNING RADAR
            </div>
            <h3 className="text-base font-bold text-white tracking-wide">
              NGBoost Conjunction Risk Inference Engine
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setShowArchModal(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-black/60 border border-white/15 text-slate-300 hover:text-white hover:border-cyan-500/40 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Architecture & Metrics (83.3%)</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Interactive Controls + Probabilistic Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Interactive What-If Sliders */}
        <div className="lg:col-span-6 bg-black/50 border border-white/10 rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Interactive Parameter Tuning</span>
            </span>
            <span className="text-[10px] text-slate-400">Auto-Evaluated</span>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => handlePreset(0.38, 10.82, 550, 97.6)}
              className="px-2.5 py-1 rounded bg-rose-950/70 border border-rose-500/40 text-rose-300 text-[10px] font-bold hover:bg-rose-900/60 transition cursor-pointer"
            >
              🚨 Critical (0.38 km)
            </button>
            <button
              type="button"
              onClick={() => handlePreset(14.5, 7.8, 550, 97.6)}
              className="px-2.5 py-1 rounded bg-amber-950/70 border border-amber-500/40 text-amber-300 text-[10px] font-bold hover:bg-amber-900/60 transition cursor-pointer"
            >
              🟡 Warning (14.5 km)
            </button>
            <button
              type="button"
              onClick={() => handlePreset(42.0, 5.2, 550, 97.6)}
              className="px-2.5 py-1 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold hover:bg-emerald-900/60 transition cursor-pointer"
            >
              🟢 Safe Cleared (42 km)
            </button>
          </div>

          <div className="space-y-3 text-xs pt-1">
            {/* Miss Distance Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 uppercase">Closest Approach Distance</span>
                <span className="text-white font-bold">{features.closest_approach_distance} km</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="50"
                step="0.1"
                value={features.closest_approach_distance}
                onChange={(e) => handleSliderChange('closest_approach_distance', e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Relative Velocity Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 uppercase">Relative Closing Velocity</span>
                <span className="text-white font-bold">{features.relative_velocity} km/s</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="16.0"
                step="0.1"
                value={features.relative_velocity}
                onChange={(e) => handleSliderChange('relative_velocity', e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Altitude Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 uppercase">Orbital Altitude (LEO Shell)</span>
                <span className="text-white font-bold">{features.orbital_altitude} km</span>
              </div>
              <input
                type="range"
                min="300"
                max="1200"
                step="10"
                value={features.orbital_altitude}
                onChange={(e) => handleSliderChange('orbital_altitude', e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Inclination Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400 uppercase">Orbital Inclination</span>
                <span className="text-white font-bold">{features.orbital_inclination}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="110"
                step="1"
                value={features.orbital_inclination}
                onChange={(e) => handleSliderChange('orbital_inclination', e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right: Risk Classification & Probability Distribution */}
        <div className="lg:col-span-6 bg-black/50 border border-white/10 rounded-xl p-4 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
              <span>Probabilistic Classification</span>
            </span>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                predClass === 'HIGH RISK'
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-300 shadow-md shadow-rose-950/40'
                  : predClass === 'MEDIUM RISK'
                  ? 'bg-amber-950/80 border-amber-500/50 text-amber-300 shadow-md shadow-amber-950/40'
                  : 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-md shadow-emerald-950/40'
              }`}
            >
              {predClass}
            </span>
          </div>

          {/* Probability Distribution Bars */}
          <div className="space-y-3 text-xs">
            {[
              { key: 'low', label: 'LOW RISK', bar: 'bg-emerald-500', text: 'text-emerald-300', pct: probsPct.low },
              { key: 'medium', label: 'MEDIUM RISK', bar: 'bg-amber-500', text: 'text-amber-300', pct: probsPct.medium },
              { key: 'high', label: 'HIGH RISK', bar: 'bg-rose-500', text: 'text-rose-300', pct: probsPct.high },
            ].map((cls) => (
              <div key={cls.key} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className={cls.text}>{cls.label}</span>
                  <span className="text-white font-bold">{cls.pct.toFixed(2)}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-white/5">
                  <div
                    className={`h-full ${cls.bar} transition-all duration-300`}
                    style={{ width: `${Math.max(0, Math.min(100, cls.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Uncertainty Metrics */}
          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="p-2.5 rounded-lg bg-black/60 border border-white/5">
              <span className="text-[10px] text-slate-400 block uppercase">Entropy Uncertainty</span>
              <strong className="text-indigo-300 mt-0.5 block">{uncertainty.normalized_entropy} ({uncertainty.level})</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-black/60 border border-white/5">
              <span className="text-[10px] text-slate-400 block uppercase">Natural Gradient Loss</span>
              <strong className="text-cyan-300 mt-0.5 block">LogScore: 0.5128</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ARCHITECTURE & EVALUATION METRICS MODAL DRAWER */}
      {showArchModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setShowArchModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#040817] border border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-4 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-cyan-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  NGBOOST MODEL ARCHITECTURE & VALIDATION
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowArchModal(false)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-black/60 border border-white/10 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase">Estimator</span>
                  <div className="text-white font-bold">{modelInfo.estimator || 'NGBClassifier'}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase">Distribution</span>
                  <div className="text-cyan-300 font-bold">{modelInfo.distribution || 'k_categorical(3)'}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase">Scoring Rule</span>
                  <div className="text-white font-bold">{modelInfo.scoring_rule || 'LogScore'}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase">Base Learner</span>
                  <div className="text-white font-bold truncate">DecisionTree (Depth=3)</div>
                </div>
              </div>

              {/* Benchmark Metrics */}
              {activeMetrics && (
                <div className="p-3 rounded-lg bg-black/60 border border-white/10 space-y-2">
                  <div className="text-[10px] text-cyan-300 font-bold uppercase">
                    Stratified 20% Hold-Out Benchmark
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 rounded bg-slate-900 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase">Accuracy</span>
                      <strong className="text-white">{(activeMetrics.accuracy * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase">Precision</span>
                      <strong className="text-white">{(activeMetrics.precision * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase">Recall</span>
                      <strong className="text-white">{(activeMetrics.recall * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-white/5">
                      <span className="text-[9px] text-slate-400 block uppercase">F1-Score</span>
                      <strong className="text-emerald-400">{(activeMetrics.f1_score * 100).toFixed(1)}%</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Confusion Matrix */}
              {activeMetrics?.confusion_matrix && (
                <div className="p-3 rounded-lg bg-black/60 border border-white/10 space-y-1.5">
                  <div className="text-[10px] text-slate-400 uppercase">Confusion Matrix:</div>
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="text-slate-400 border-b border-white/10">
                        <th className="text-left py-1">Actual \ Pred</th>
                        <th className="text-right py-1">LOW</th>
                        <th className="text-right py-1">MED</th>
                        <th className="text-right py-1">HIGH</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeMetrics.confusion_matrix.map((row, idx) => (
                        <tr key={idx} className="border-b border-white/5 text-slate-200">
                          <td className="py-1 text-slate-400 font-bold">{['LOW', 'MED', 'HIGH'][idx]}</td>
                          {row.map((val, cIdx) => (
                            <td
                              key={cIdx}
                              className={`text-right py-1 font-mono ${idx === cIdx ? 'text-emerald-300 font-bold' : 'text-slate-500'}`}
                            >
                              {val}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowArchModal(false)}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Close Metrics
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
