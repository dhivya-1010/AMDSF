import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Play, Pause, Compass, Move } from 'lucide-react';

/**
 * GlobeInteractiveControls
 * Tactical HUD overlay controls for 3D interactive globes
 */
export default function GlobeInteractiveControls({
  zoom,
  yaw,
  pitch,
  autoRotate,
  onZoomIn,
  onZoomOut,
  onResetView,
  onToggleAutoRotate,
  isDragging,
  className = '',
}) {
  return (
    <>
      {/* Tactical HUD Controls (Bottom-Right / Floating) */}
      <div
        className={`absolute bottom-3 right-3 flex items-center gap-1.5 p-1.5 rounded-lg bg-[#040814]/90 backdrop-blur-md border border-white/10 shadow-xl z-20 font-mono text-xs ${className}`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          className="p-1.5 rounded hover:bg-cyan-950/60 text-slate-300 hover:text-cyan-300 border border-transparent hover:border-cyan-500/30 transition cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          className="p-1.5 rounded hover:bg-cyan-950/60 text-slate-300 hover:text-cyan-300 border border-transparent hover:border-cyan-500/30 transition cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <div className="w-[1px] h-4 bg-white/10 mx-0.5" />

        <button
          type="button"
          onClick={onToggleAutoRotate}
          title={autoRotate ? 'Pause Auto-Spin' : 'Resume Auto-Spin'}
          className={`p-1.5 rounded transition cursor-pointer border ${
            autoRotate
              ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(0,242,254,0.25)]'
              : 'hover:bg-cyan-950/40 text-slate-400 border-transparent'
          }`}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onResetView}
          title="Reset 3D Vantage View"
          className="p-1.5 rounded hover:bg-cyan-950/60 text-slate-300 hover:text-cyan-300 border border-transparent hover:border-cyan-500/30 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Real-time 3D Telemetry Readout (Bottom-Left) */}
      <div className="absolute bottom-3 left-3 flex items-center gap-2 text-[10px] font-mono text-cyan-400/80 pointer-events-none z-10">
        <div className="px-2 py-0.5 rounded bg-[#040814]/85 border border-cyan-500/25 flex items-center gap-2">
          <Move className={`w-3 h-3 ${isDragging ? 'text-cyan-300 animate-pulse' : 'text-slate-400'}`} />
          <span className="hidden sm:inline text-slate-400">VANTAGE:</span>
          <span>YAW: <strong className="text-white">{yaw.toFixed(0)}°</strong></span>
          <span>PITCH: <strong className="text-white">{pitch.toFixed(0)}°</strong></span>
          <span>SCALE: <strong className="text-white">{zoom.toFixed(2)}x</strong></span>
        </div>
      </div>
    </>
  );
}
