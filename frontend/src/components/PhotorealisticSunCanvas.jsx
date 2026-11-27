import React, { useRef, useEffect, useState } from 'react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import solarBgImg from '../assets/images/solar_dynamics_sun.jpg';
import { playClick } from '../utils/spaceAudio';
import { projectLatLon } from '../utils/globe3DMath';

// Realistic Heliophysics Active Regions (Heliographic Coordinates)
const SOLAR_ACTIVE_REGIONS = [
  {
    id: 'AR3664',
    name: 'Active Region NOAA 3664',
    type: 'Complex Beta-Gamma-Delta Sunspot Group',
    lat: -18,
    lon: 42,
    area_msh: 1650,
    magClass: 'β-γ-δ (Extreme Magnetic Shear)',
    flareProb: { C: 99, M: 85, X: 38 },
    historicalFlares: ['X5.8', 'X8.7', 'M9.4'],
    status: 'ACTIVE ERUPTIVE',
    temperature: '4,200 K (Umbra) / 1.8M K (Corona)',
    description:
      'Super-complex active region spanning >15 Earth diameters. Intense magnetic shear along neutral inversion line capable of generating super-synoptic CMEs and extreme EUV radio blackouts.',
  },
  {
    id: 'AR3668',
    name: 'Active Region NOAA 3668',
    type: 'Bipolar Active Region',
    lat: 15,
    lon: -25,
    area_msh: 580,
    magClass: 'β-γ (Moderate Complexity)',
    flareProb: { C: 80, M: 45, X: 12 },
    historicalFlares: ['M3.1', 'C8.5'],
    status: 'QUIET RECOVERY',
    temperature: '4,500 K (Umbra) / 1.5M K (Corona)',
    description:
      'Moderately stable bipolar group in the northern hemisphere. Displaying stable magnetic inversion line with routine C-class and occasional M-class flaring.',
  },
  {
    id: 'AR3672',
    name: 'Active Region NOAA 3672',
    type: 'Emerging Magnetic Flux Region',
    lat: -12,
    lon: -70,
    area_msh: 340,
    magClass: 'β (Simple Dipole)',
    flareProb: { C: 60, M: 20, X: 4 },
    historicalFlares: ['C4.2'],
    status: 'EMERGING',
    temperature: '4,700 K / 1.4M K (Corona)',
    description:
      'Newly emerging magnetic dipole rotating over the eastern solar limb with developing coronal loops.',
  },
  {
    id: 'CH-92',
    name: 'Coronal Hole CH-92',
    type: 'Unipolar Open Magnetic Field Zone',
    lat: 52,
    lon: 20,
    area_msh: 3200,
    magClass: 'Open Unipolar (+) Field',
    flareProb: { C: 5, M: 1, X: 0 },
    historicalFlares: [],
    status: 'HIGH-SPEED STREAM SOURCE',
    temperature: '900,000 K (Dark Depleted Corona)',
    description:
      'Large high-latitude coronal hole where magnetic field lines extend freely into interplanetary space, generating high-speed solar wind streams (650-750 km/s).',
  },
];

export default function PhotorealisticSunCanvas({
  simulationScenario = 'LIVE',
  weatherData = {},
}) {
  const canvasRef = useRef(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [showMagneticGrid, setShowMagneticGrid] = useState(true);
  const [showParkerSpirals, setShowParkerSpirals] = useState(true);

  // 3D Interactive Controller
  const {
    yaw,
    pitch,
    zoom,
    yawRad,
    pitchRad,
    isDragging,
    autoRotate,
    toggleAutoRotate,
    resetView,
    zoomIn,
    zoomOut,
    handlers,
  } = useInteractiveGlobe({
    initialYaw: 25,
    initialPitch: 12,
    initialZoom: 1.0,
    minZoom: 0.65,
    maxZoom: 2.2,
    autoRotateSpeed: 0.08,
  });

  // Load NASA SDO Solar Texture
  const [solarImg, setSolarImg] = useState(null);
  useEffect(() => {
    const img = new Image();
    img.src = solarBgImg;
    img.crossOrigin = 'anonymous';
    img.onload = () => setSolarImg(img);
  }, []);

  // Main Photorealistic Solar Render Engine (60 FPS Canvas)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let time = 0;

    const render = () => {
      time += 0.025;
      const width = canvas.width;
      const height = canvas.height;
      const cx = width * 0.48;
      const cy = height * 0.5;
      const baseR = 150;
      const R = baseR * zoom;

      // 1. DEEP SPACE COSMIC BACKDROP
      ctx.fillStyle = '#020409';
      ctx.fillRect(0, 0, width, height);

      // Starfield with realistic astronomical colors & subtle twinkle
      const starCount = 140;
      for (let i = 0; i < starCount; i++) {
        // Deterministic pseudo-random stars
        const sx = ((i * 137.5 + 43) % width);
        const sy = ((i * 293.7 + 89) % height);
        const distFromSun = Math.hypot(sx - cx, sy - cy);
        
        // Stars dim near the blinding solar corona
        if (distFromSun < R * 1.5) continue;

        const twinkle = Math.sin(time * 2.5 + i * 1.7) * 0.35 + 0.65;
        const starSize = ((i % 5) === 0 ? 1.8 : 1.0) * (distFromSun > R * 2.2 ? 1 : 0.6);
        const starColor = (i % 7 === 0) ? '#bae6fd' : (i % 11 === 0 ? '#fef08a' : '#f8fafc');

        ctx.fillStyle = starColor;
        ctx.globalAlpha = twinkle * (distFromSun > R * 2.5 ? 0.85 : 0.45);
        ctx.beginPath();
        ctx.arc(sx, sy, starSize, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      // 2. VOLUMETRIC CORONAL ATMOSPHERE (Thomson/Rayleigh Scattering)
      // Layer A: Distant outer corona heat haze
      const coronaOuter = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 2.4);
      coronaOuter.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
      coronaOuter.addColorStop(0.25, 'rgba(245, 158, 11, 0.28)');
      coronaOuter.addColorStop(0.55, 'rgba(180, 83, 9, 0.12)');
      coronaOuter.addColorStop(0.85, 'rgba(124, 45, 18, 0.04)');
      coronaOuter.addColorStop(1, 'transparent');
      ctx.fillStyle = coronaOuter;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Layer B: Intense Inner K-Corona & EUV Chromospheric Halo
      const coronaInner = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.35);
      coronaInner.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      coronaInner.addColorStop(0.3, 'rgba(254, 240, 138, 0.85)');
      coronaInner.addColorStop(0.65, 'rgba(245, 158, 11, 0.6)');
      coronaInner.addColorStop(0.9, 'rgba(234, 88, 12, 0.3)');
      coronaInner.addColorStop(1, 'transparent');
      ctx.fillStyle = coronaInner;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Layer C: Dynamic Coronal Streamers (Extending into interplanetary space)
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.4;
      const streamerCount = 28;
      for (let s = 0; s < streamerCount; s++) {
        const angle = (s * (360 / streamerCount) * Math.PI) / 180 + yawRad * 0.15;
        const pulse = Math.sin(time * 3 + s * 1.2) * 0.18 + 0.82;
        const streamerLen = R * (1.28 + (s % 4) * 0.22 * pulse);

        const x1 = cx + Math.cos(angle) * (R * 0.98);
        const y1 = cy + Math.sin(angle) * (R * 0.98);
        const x2 = cx + Math.cos(angle) * streamerLen;
        const y2 = cy + Math.sin(angle) * streamerLen;

        ctx.globalAlpha = 0.25 * pulse;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. CORONAL PROMINENCE LOOPS (Superheated Magnetic Plasma Arches)
      ctx.save();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#fb923c';
      ctx.shadowColor = '#ea580c';
      ctx.shadowBlur = 12;

      // Prominence Arch 1 (North Pole Limb)
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.35, cy - R * 0.95);
      ctx.quadraticCurveTo(cx - R * 0.15, cy - R * 1.28, cx + R * 0.08, cy - R * 0.98);
      ctx.stroke();

      // Prominence Arch 2 (Eastern Equator Limb)
      ctx.beginPath();
      ctx.moveTo(cx + R * 0.96, cy - R * 0.22);
      ctx.quadraticCurveTo(cx + R * 1.25, cy - R * 0.02, cx + R * 0.94, cy + R * 0.24);
      ctx.stroke();
      ctx.restore();

      // 4. PHOTOREALISTIC 3D SOLAR PHOTOSPHERE DISC
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip(); // Clip everything to the spherical horizon

      if (solarImg) {
        // Sample NASA SDO Extreme-Ultraviolet Photographic Texture
        // Apply differential rotational offset based on user yaw and pitch
        const rotX = (yawRad * 120 + time * 8) % solarImg.width;
        const rotY = pitchRad * 80;

        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.drawImage(
          solarImg,
          rotX < 0 ? rotX + solarImg.width : rotX,
          Math.max(0, Math.min(solarImg.height - R * 2, (solarImg.height / 2) - R + rotY)),
          R * 2,
          R * 2,
          cx - R,
          cy - R,
          R * 2,
          R * 2
        );
        ctx.restore();
      }

      // Searing Thermonuclear Core & Solar Limb Darkening Gradient
      // Real stars exhibit intense limb darkening: center is brilliant white/yellow, limb is deep amber/crimson
      const limbDarkening = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      limbDarkening.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      limbDarkening.addColorStop(0.25, 'rgba(254, 240, 138, 0.2)');
      limbDarkening.addColorStop(0.65, 'rgba(234, 88, 12, 0.15)');
      limbDarkening.addColorStop(0.88, 'rgba(154, 52, 18, 0.55)');
      limbDarkening.addColorStop(0.97, 'rgba(69, 26, 3, 0.85)');
      limbDarkening.addColorStop(1.0, 'rgba(28, 7, 1, 0.98)');
      ctx.fillStyle = limbDarkening;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // Dynamic Convective Plasma Granulation Cells (Boiling surface turbulence)
      ctx.save();
      const granCount = 36;
      for (let g = 0; g < granCount; g++) {
        const gLat = -50 + ((g * 29) % 100);
        const gLon = -120 + ((g * 47) % 240);
        const pt = projectLatLon(gLat, gLon, yawRad, pitchRad, cx, cy, R);

        if (pt.z > 0) {
          const gPulse = Math.sin(time * 4 + g * 2.1) * 0.35 + 0.65;
          const gRad = (7 + (g % 5) * 2.2) * zoom;
          const gGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, gRad);
          gGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
          gGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.18)');
          gGrad.addColorStop(1, 'transparent');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, gRad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Heliographic Coordinate Grid (Optional Overlay)
      if (showMagneticGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.18)';
        ctx.lineWidth = 0.7;
        ctx.setLineDash([4, 3]);

        // Solar Equator
        ctx.beginPath();
        for (let l = -90; l <= 90; l += 5) {
          const pt = projectLatLon(0, l, yawRad, pitchRad, cx, cy, R);
          if (pt.z > 0) {
            if (l === -90) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      // Active Sunspot Regions & Magnetic Plages
      SOLAR_ACTIVE_REGIONS.forEach((ar) => {
        const pt = projectLatLon(ar.lat, ar.lon, yawRad, pitchRad, cx, cy, R);
        if (pt.z > 0.05) {
          const isSelected = selectedRegion?.id === ar.id;
          const isFlareActive = simulationScenario === 'FLARE' && ar.id === 'AR3664';

          // Glowing Magnetic Plage (Superheated Chromosphere)
          const plageR = Math.max(10, (ar.area_msh / 90) * zoom);
          const plageGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, plageR);
          plageGrad.addColorStop(0, isFlareActive ? 'rgba(255, 255, 255, 0.98)' : 'rgba(254, 240, 138, 0.75)');
          plageGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.45)');
          plageGrad.addColorStop(1, 'transparent');
          ctx.fillStyle = plageGrad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, plageR, 0, Math.PI * 2);
          ctx.fill();

          // Dark Sunspot Umbra (Depressed Magnetic Core)
          ctx.fillStyle = '#1c0701';
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 1.2;
          const umbraR = Math.max(4, (ar.area_msh / 220) * zoom);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, umbraR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Satellite corelets for multi-spot complex
          if (ar.area_msh > 500) {
            ctx.beginPath();
            ctx.arc(pt.x + 5 * zoom, pt.y - 3 * zoom, 2.5 * zoom, 0, Math.PI * 2);
            ctx.arc(pt.x - 4 * zoom, pt.y + 4 * zoom, 2.8 * zoom, 0, Math.PI * 2);
            ctx.fill();
          }

          // Blinding X-Class Flare Optical Flash
          if (isFlareActive) {
            ctx.save();
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 24;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 16 * zoom, 0, Math.PI * 2);
            ctx.fill();

            // Anamorphic Telescope Lens Glare Streaks
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(pt.x - 90 * zoom, pt.y);
            ctx.lineTo(pt.x + 90 * zoom, pt.y);
            ctx.moveTo(pt.x, pt.y - 90 * zoom);
            ctx.lineTo(pt.x, pt.y + 90 * zoom);
            ctx.stroke();
            ctx.restore();
          }

          // Label
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
          ctx.shadowColor = 'rgba(0,0,0,0.95)';
          ctx.shadowBlur = 4;
          ctx.fillText(ar.id, pt.x + 12, pt.y - 4);
        }
      });

      ctx.restore(); // End clipping

      // 5. CORONAL MASS EJECTION (CME) SHOCKWAVE EXPANSION
      if (simulationScenario === 'CME') {
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#ea580c';
        ctx.shadowBlur = 18;
        ctx.setLineDash([14, 8]);
        ctx.beginPath();
        ctx.ellipse(cx + R * 0.75, cy, R * 1.45, R * 0.95, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(cx + R * 0.95, cy, R * 1.75, R * 1.15, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. PARKER SPIRAL INTERPLANETARY MAGNETIC FIELD
      if (showParkerSpirals) {
        ctx.save();
        ctx.strokeStyle = simulationScenario === 'CME' ? 'rgba(244, 63, 94, 0.7)' : 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = simulationScenario === 'CME' ? 2.4 : 1.2;
        ctx.setLineDash([6, 5]);

        ctx.beginPath();
        ctx.moveTo(cx + R * 0.85, cy - R * 0.15);
        ctx.bezierCurveTo(cx + R * 1.45, cy - R * 0.25, cx + R * 2.2, cy + R * 0.1, width - 40, cy + 50);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + R * 0.75, cy + R * 0.35);
        ctx.bezierCurveTo(cx + R * 1.35, cy + R * 0.55, cx + R * 2.0, cy + R * 0.85, width - 40, cy + 160);
        ctx.stroke();
        ctx.restore();
      }

      // 7. CELESTIAL OBJECT: PARKER SOLAR PROBE SPACECRAFT (Perihelion Orbit)
      const pspAngle = ((-time * 0.8 + 120) * Math.PI) / 180;
      const px = cx + Math.cos(pspAngle) * (R * 1.55);
      const py = cy + Math.sin(pspAngle) * (R * 0.95);

      ctx.save();
      ctx.translate(px, py);
      // Heat shield facing Sun
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 8;
      ctx.fillRect(-2, -5, 4, 10);
      // Golden Spacecraft chassis
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(2, -3, 6, 6);
      // Blue solar arrays
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(8, -6, 4, 12);

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 4;
      ctx.fillText('PARKER SOLAR PROBE', 16, 0);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.fillText('0.046 AU PERIHELION', 16, 10);
      ctx.restore();

      // 8. CELESTIAL OBJECT: TERRESTRIAL MAGNETOSPHERE AT 1.0 AU (EARTH & MOON)
      const earthX = width - 75;
      const earthY = cy + 40;
      const moonAngle = (time * 1.5);
      const moonX = earthX + Math.cos(moonAngle) * 24;
      const moonY = earthY + Math.sin(moonAngle) * 12;

      ctx.save();
      // Terrestrial Bow Shock (Deflecting Solar Wind Plasma)
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = simulationScenario === 'CME' ? 2.8 : 1.6;
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(earthX - 10, earthY, 32, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      // Photorealistic Earth Sphere
      ctx.shadowBlur = 0;
      const earthGrad = ctx.createRadialGradient(earthX - 4, earthY - 4, 2, earthX, earthY, 15);
      earthGrad.addColorStop(0, '#38bdf8');
      earthGrad.addColorStop(0.4, '#0284c7');
      earthGrad.addColorStop(0.8, '#1e3a8a');
      earthGrad.addColorStop(1, '#081836');
      ctx.fillStyle = earthGrad;
      ctx.beginPath();
      ctx.arc(earthX, earthY, 14, 0, Math.PI * 2);
      ctx.fill();

      // Earth Continents
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(earthX - 3, earthY - 2, 4.5, 0, Math.PI * 2);
      ctx.arc(earthX + 4, earthY + 3, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Earth Terminator Shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      ctx.beginPath();
      ctx.arc(earthX, earthY, 14, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();

      // Miniature Moon
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Labels
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EARTH (1.0 AU)', earthX, earthY + 28);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.fillText('BOW SHOCK DEFLECTION', earthX, earthY + 38);
      ctx.restore();

      // 9. ANIMATED SOLAR WIND PARTICLES (Streaming continuously from Sun to Earth)
      ctx.save();
      for (let p = 0; p < 12; p++) {
        const prog = ((time * 35 + p * 42) % 460) / 460;
        const partX = cx + R * 0.85 + prog * (earthX - (cx + R * 0.85));
        const partY = cy - R * 0.15 + Math.sin(prog * Math.PI) * 45 + prog * (earthY - (cy - R * 0.15));

        ctx.fillStyle = simulationScenario === 'CME' ? '#f43f5e' : '#fef08a';
        ctx.shadowColor = simulationScenario === 'CME' ? '#e11d48' : '#f59e0b';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(partX, partY, simulationScenario === 'CME' ? 2.4 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [yawRad, pitchRad, zoom, solarImg, simulationScenario, showMagneticGrid, showParkerSpirals]);

  // Click on Sunspot region detection
  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const cx = canvas.width * 0.48;
    const cy = canvas.height * 0.5;
    const R = 150 * zoom;

    // Check distance to active regions
    for (const ar of SOLAR_ACTIVE_REGIONS) {
      const pt = projectLatLon(ar.lat, ar.lon, yawRad, pitchRad, cx, cy, R);
      if (pt.z > 0.05) {
        const d = Math.hypot(clickX - pt.x, clickY - pt.y);
        if (d < 22 * zoom) {
          playClick();
          setSelectedRegion(ar);
          return;
        }
      }
    }
  };

  return (
    <div
      className="relative w-full h-[480px] sm:h-[530px] rounded-2xl bg-[#020409] border border-amber-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-amber-950/20"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      onClick={handleCanvasClick}
      {...handlers}
    >
      <canvas
        ref={canvasRef}
        width={900}
        height={500}
        className="w-full h-full object-contain"
      />

      {/* TOP INFORMATIVE STATUS BANNER */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#030712]/90 border border-amber-500/35 text-[11px] font-mono text-amber-300 backdrop-blur-md shadow-lg">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
        <span>NASA SDO 304Å / 171Å PHOTOREALISTIC THERMONUCLEAR SIMULATOR • DRAG TO ROTATE SUN</span>
      </div>

      {/* VIEW TOGGLE SWITCHES (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playClick();
            setShowMagneticGrid(!showMagneticGrid);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showMagneticGrid
              ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showMagneticGrid ? 'MAGNETIC GRID: ON' : 'MAGNETIC GRID: OFF'}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playClick();
            setShowParkerSpirals(!showParkerSpirals);
          }}
          className={`px-2.5 py-1 rounded border transition cursor-pointer ${
            showParkerSpirals
              ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
              : 'bg-black/60 border-white/10 text-slate-400 hover:text-white'
          }`}
        >
          {showParkerSpirals ? 'PARKER SPIRALS: ON' : 'PARKER SPIRALS: OFF'}
        </button>
      </div>

      {/* TACTICAL HUD CONTROLS (Bottom Right) */}
      <GlobeInteractiveControls
        zoom={zoom}
        yaw={yaw}
        pitch={pitch}
        autoRotate={autoRotate}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onResetView={resetView}
        onToggleAutoRotate={toggleAutoRotate}
        isDragging={isDragging}
      />

      {/* ACTIVE REGION INSPECTION MODAL DRAWER */}
      {selectedRegion && (
        <div
          className="absolute inset-y-0 right-0 w-full sm:w-96 bg-[#040817]/95 border-l border-amber-500/40 p-5 z-20 overflow-y-auto backdrop-blur-xl shadow-2xl font-mono space-y-4 animate-in slide-in-from-right duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between pb-3 border-b border-amber-500/20">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
              <h3 className="font-bold text-white text-sm tracking-wider uppercase">
                {selectedRegion.id} DOSSIER
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRegion(null)}
              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Classification</span>
              <span className="font-bold text-amber-300">{selectedRegion.name}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Magnetic Complexity</span>
              <span className="font-bold text-cyan-300">{selectedRegion.magClass}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Surface Area</span>
              <span className="text-white font-bold">{selectedRegion.area_msh} MSH (Millionths of Solar Hemi)</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Estimated Temperature</span>
              <span className="text-amber-200 font-bold">{selectedRegion.temperature}</span>
            </div>
            <div className="pt-2 border-t border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Flare Probabilities</span>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-black/60 p-2 rounded border border-white/10">
                  <span className="text-[9px] text-slate-400 block">C-Class</span>
                  <span className="text-emerald-400 font-bold">{selectedRegion.flareProb.C}%</span>
                </div>
                <div className="bg-black/60 p-2 rounded border border-white/10">
                  <span className="text-[9px] text-slate-400 block">M-Class</span>
                  <span className="text-amber-400 font-bold">{selectedRegion.flareProb.M}%</span>
                </div>
                <div className="bg-black/60 p-2 rounded border border-white/10">
                  <span className="text-[9px] text-slate-400 block">X-Class</span>
                  <span className="text-rose-400 font-bold">{selectedRegion.flareProb.X}%</span>
                </div>
              </div>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed pt-2 border-t border-white/10">
              {selectedRegion.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
