import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

export default function MissionCharts({ chartData }) {
  const defaultBreakdown = [
    { name: 'Debris Conjunction', risk_index: 18, domain: 'SSA' },
    { name: 'Space Weather', risk_index: 14, domain: 'Heliophysics' },
    { name: 'Launch Staging', risk_index: 15, domain: 'Propulsion' },
    { name: 'Coverage Gap', risk_index: 12, domain: 'Geometry' },
  ];
  const rawBreakdown = (chartData?.risk_breakdown && chartData.risk_breakdown.length > 0)
    ? chartData.risk_breakdown
    : defaultBreakdown;

  const riskBreakdown = rawBreakdown.map((item) => ({
    ...item,
    risk_index: item.risk_index ?? 0,
    isUnavailable: item.risk_index === null || item.risk_index === undefined,
  }));

  const defaultWindows = [
    { date: '2026-10-13', offset_days: -2, readiness: 91, debris_risk: 19.5, weather_risk: 16.0, coverage_score: 88.4 },
    { date: '2026-10-14', offset_days: -1, readiness: 93, debris_risk: 18.8, weather_risk: 15.0, coverage_score: 88.4 },
    { date: '2026-10-15', offset_days: 0, readiness: 94, debris_risk: 18.0, weather_risk: 14.0, coverage_score: 88.4 },
    { date: '2026-10-16', offset_days: 1, readiness: 92, debris_risk: 18.5, weather_risk: 15.5, coverage_score: 88.4 },
    { date: '2026-10-17', offset_days: 2, readiness: 90, debris_risk: 19.8, weather_risk: 17.0, coverage_score: 88.4 },
  ];
  const windowComparison = (chartData?.launch_window_comparison && chartData.launch_window_comparison.length > 0)
    ? chartData.launch_window_comparison
    : defaultWindows;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#030712] border border-cyan-500/40 p-2.5 rounded-lg shadow-2xl text-xs font-mono">
          <p className="text-cyan-300 font-semibold mb-1 font-display uppercase tracking-wider">{label}</p>
          {payload.map((item, index) => (
            <p key={index} style={{ color: item.color }} className="flex justify-between gap-4">
              <span>{item.name}:</span>
              <span className="font-bold">
                {item.payload?.isUnavailable ? 'Unavailable' : `${item.value}${item.name.includes('%') || item.name.includes('Coverage') ? '%' : ''}`}
              </span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Chart A: Mission Risk Breakdown */}
      <div className="bg-[#070d1b]/90 border border-white/[0.08] hover:border-cyan-500/30 rounded-xl p-5 shadow-2xl backdrop-blur-md flex flex-col transition hud-corner-ticks">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] mb-4">
          <div>
            <h3 className="text-sm font-bold font-display uppercase tracking-wider text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_#f43f5e]" />
              DOMAIN RISK FACTOR BREAKDOWN
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 font-sans">
              Measured vulnerability index per agent domain (0 = Minimal, 100 = Critical)
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          {riskBreakdown.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 font-mono">
              No risk breakdown calculated yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskBreakdown} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#16274e" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" stroke="#64748b" tick={{ fill: '#e2e8f0', fontSize: 11 }} width={135} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="risk_index" name="Risk Index" fill="#f43f5e" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Chart B: Candidate Launch Window Comparison */}
      <div className="bg-[#070d1b]/90 border border-white/[0.08] hover:border-cyan-500/30 rounded-xl p-5 shadow-2xl backdrop-blur-md flex flex-col transition hud-corner-ticks">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] mb-4">
          <div>
            <h3 className="text-sm font-bold font-display uppercase tracking-wider text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f2fe]" />
              CANDIDATE EPOCH COMPARISON
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 font-sans">
              Deterministic readiness, coverage & propagated risk across flexibility window
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          {windowComparison.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-amber-200 font-mono text-center px-4">
              Candidate launch-window comparison unavailable until required domain telemetry is present.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={windowComparison} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2b4c" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="readiness" name="Readiness" fill="#10b981" radius={[3, 3, 0, 0]} barSize={14} />
                <Bar dataKey="coverage_score" name="Coverage %" fill="#00f2fe" radius={[3, 3, 0, 0]} barSize={14} />
                <Bar dataKey="debris_risk" name="Debris Risk" fill="#f43f5e" radius={[3, 3, 0, 0]} barSize={14} />
                <Bar dataKey="weather_risk" name="Weather Risk" fill="#f59e0b" radius={[3, 3, 0, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
