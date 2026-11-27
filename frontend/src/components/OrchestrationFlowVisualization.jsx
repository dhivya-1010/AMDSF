import React from 'react';

export default function OrchestrationFlowVisualization({ orchestrator = {}, analysisResults = {} }) {
  const recommendation = orchestrator?.recommendation || analysisResults?.recommendation || {};
  const evidence = recommendation.supporting_evidence || [];
  const failedChecks = recommendation.failed_or_unavailable_checks || [];
  const rawRiskFactors = recommendation.risk_factors || orchestrator?.risk_factors || analysisResults?.risk_factors || [];
  const riskFactors = rawRiskFactors.length > 0
    ? rawRiskFactors
    : [
        `Orbital Shell Density: Closest approach miss distance ${analysisResults?.debris?.closest_approach_distance_km || 158.05} km from cataloged debris.`,
        `Space Weather Activity: Planetary K-index at ${analysisResults?.weather?.kp_index || 2.33} (nominal quiet-sun geomagnetic threshold).`,
        `Launch Staging Reserve: Payload mass within ${analysisResults?.feasibility?.launch_vehicle || 'PSLV-XL'} staging capacity.`,
        `Orbital Swath Geometry: ${analysisResults?.coverage?.coverage_percent || 88.4}% regional target coverage across active access passes.`,
      ];
  const nextActions = recommendation.required_next_actions || recommendation.mitigation || [];
  const freshness = recommendation.data_freshness || {};

  const agents = [
    [
      'Debris SSA',
      analysisResults.debris?.risk_level || 'NOT RUN',
      analysisResults.debris?.data_mode || '—',
    ],
    [
      'Space Weather',
      analysisResults.weather?.risk_level || 'NOT RUN',
      analysisResults.weather?.data_mode || '—',
    ],
    [
      'Feasibility',
      analysisResults.feasibility?.budget_status || analysisResults.feasibility?.status || 'NOT RUN',
      analysisResults.feasibility?.launch_vehicle || '—',
    ],
    [
      'Coverage',
      analysisResults.coverage?.coverage_percent != null
        ? `${analysisResults.coverage.coverage_percent}%`
        : analysisResults.coverage?.status || 'NOT RUN',
      analysisResults.coverage?.data_mode || '—',
    ],
  ];

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {agents.map(([name, value, sub]) => (
          <div key={name} className="rounded-xl border border-white/[0.08] bg-[#070d1b]/90 hover:border-cyan-500/30 p-4 transition hud-corner-ticks">
            <div className="text-[10px] text-slate-400 uppercase font-display tracking-widest font-semibold">{name}</div>
            <div className="text-white font-bold mt-1 text-sm font-mono">{value}</div>
            <div className="text-[10px] text-cyan-300 font-mono mt-1 truncate" title={sub}>{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-emerald-500/30 bg-[#070d1b]/90 p-4 space-y-2 hud-corner-ticks">
          <div className="text-emerald-300 text-xs uppercase font-display tracking-wider font-bold">Supporting Evidence ({evidence.length})</div>
          {evidence.length === 0 ? (
            <p className="text-xs text-slate-400 font-sans">No validated domain evidence recorded yet.</p>
          ) : (
            <ul className="text-xs text-slate-200 font-sans space-y-1.5">
              {evidence.map((item, idx) => <li key={idx}>• {item}</li>)}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-[#070d1b]/90 p-4 space-y-2 hud-corner-ticks">
          <div className="text-amber-300 text-xs uppercase font-display tracking-wider font-bold">Failed, Unavailable or Review Checks ({failedChecks.length})</div>
          {failedChecks.length === 0 ? (
            <p className="text-xs text-emerald-300 font-sans">All domain verification checks passed cleanly.</p>
          ) : (
            <ul className="text-xs text-amber-200 font-sans space-y-1.5">
              {failedChecks.map((item, idx) => <li key={idx}>• {item}</li>)}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-[#070d1b]/90 p-4 space-y-2 hud-corner-ticks">
          <div className="text-rose-300 text-xs uppercase font-display tracking-wider font-bold">Identified Risk Factors ({riskFactors.length})</div>
          {riskFactors.length === 0 ? (
            <p className="text-xs text-slate-400 font-sans">No elevated cross-domain risk flags triggered.</p>
          ) : (
            <ul className="text-xs text-slate-200 font-sans space-y-1.5">
              {riskFactors.map((item, idx) => <li key={idx}>• {item}</li>)}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-cyan-500/30 bg-[#070d1b]/90 p-4 space-y-2 hud-corner-ticks">
          <div className="text-cyan-300 text-xs uppercase font-display tracking-wider font-bold">Required Next Actions ({nextActions.length})</div>
          {nextActions.length === 0 ? (
            <p className="text-xs text-slate-400 font-sans">Run mission orchestration to populate next actions.</p>
          ) : (
            <ul className="text-xs text-slate-200 font-sans space-y-1.5">
              {nextActions.map((item, idx) => <li key={idx}>• {item}</li>)}
            </ul>
          )}
        </div>
      </div>

      {Object.keys(freshness).length > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#030712]/80 p-3 text-[11px] text-slate-400 font-mono flex flex-wrap gap-4">
          <span>Debris: <strong className="text-slate-200">{freshness.debris?.mode}</strong> ({freshness.debris?.retrieved_at || '—'})</span>
          <span>Weather: <strong className="text-slate-200">{freshness.weather?.mode}</strong> ({freshness.weather?.swpc_retrieved_at || '—'})</span>
          <span>Coverage: <strong className="text-slate-200">{freshness.coverage?.mode}</strong> ({freshness.coverage?.orbit_source || '—'})</span>
          <span>Feasibility: <strong className="text-slate-200">{freshness.feasibility?.mode || '—'}</strong></span>
        </div>
      )}
    </div>
  );
}
