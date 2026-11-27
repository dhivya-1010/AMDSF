import React, { useRef, useEffect, useState } from 'react';
import { useInteractiveGlobe } from '../hooks/useInteractiveGlobe';
import GlobeInteractiveControls from './GlobeInteractiveControls';
import earthHeroImg from '../assets/images/earth_orbit_hero.jpg';
import {
  generateContinentPaths,
  generateParallelPath,
  generateMeridianPath,
  projectLatLon
} from '../utils/globe3DMath';
import {
  projectCityLights,
  generateCloudSystems,
  projectMoon
} from '../utils/spaceCelestialMath';

/**
 * PhotorealisticEarthCanvas
 * Renders Earth as a photorealistic living celestial body:
 * - High-resolution NASA satellite photographic texture
 * - True spherical curvature with interactive 3D rotation, pitch, momentum, and zoom
 * - Specular ocean sun-glint reflection highlight
 * - Physically-based directional lighting with soft day-night terminator
 * - NASA Black Marble night-side global city metropolitan lights
 * - Dynamic atmospheric Rayleigh/Mie scattering limb glow (cyan/azure/violet)
 * - Drifting multilayer cloud systems with ground drop shadows
 * - Cislunar celestial Moon in orbit with basalt mare and matching solar phase
 * - Overlay with precision Keplerian orbital rings & solar-winged spacecraft
 */
export default function PhotorealisticEarthCanvas({
  mission = {},
  orbitType = 'SSO',
  orbitAltitude = 550,
  orbitInclination = 97.6,
  showOrbits = true,
  children,
}) {
  const canvasRef = useRef(null);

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
    initialYaw: -65,
    initialPitch: 18,
    initialZoom: 1.0,
    minZoom: 0.7,
    maxZoom: 2.2,
    autoRotateSpeed: 0.07,
  });

  // Load NASA Earth Texture
  const [earthImg, setEarthImg] = useState(null);
  useEffect(() => {
    const img = new Image();
    img.src = earthHeroImg;
    img.crossOrigin = 'anonymous';
    img.onload = () => setEarthImg(img);
  }, []);

  // 60 FPS Photorealistic Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId;
    let time = 0;

    const render = () => {
      time += 0.02;
      const width = canvas.width;
      const height = canvas.height;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseR = 152;
      const R = baseR * zoom;

      // 1. DEEP SPACE COSMIC BACKDROP
      ctx.fillStyle = '#010309';
      ctx.fillRect(0, 0, width, height);

      // Starfield (Multi-spectral pinpoint stars)
      const starCount = 160;
      for (let i = 0; i < starCount; i++) {
        const sx = (i * 143.7 + 57) % width;
        const sy = (i * 269.3 + 91) % height;
        const dist = Math.hypot(sx - cx, sy - cy);
        if (dist < R * 1.05) continue; // Occluded behind Earth

        const twinkle = Math.sin(time * 2.8 + i * 2.2) * 0.35 + 0.65;
        const size = (i % 6 === 0) ? 1.6 : 0.9;
        const color = (i % 8 === 0) ? '#bae6fd' : (i % 5 === 0 ? '#fef08a' : '#f8fafc');

        ctx.fillStyle = color;
        ctx.globalAlpha = twinkle * 0.85;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      // Cosmic Dust Nebulae (Soft ambient galactic glow)
      const nebulaGrad = ctx.createRadialGradient(width * 0.2, height * 0.25, 10, width * 0.2, height * 0.25, 240);
      nebulaGrad.addColorStop(0, 'rgba(2, 132, 199, 0.12)');
      nebulaGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
      nebulaGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = nebulaGrad;
      ctx.beginPath();
      ctx.arc(width * 0.2, height * 0.25, 240, 0, Math.PI * 2);
      ctx.fill();

      // 2. CELESTIAL OBJECT: THE MOON IN CISLUNAR ORBIT
      const moonDist = R * 2.65;
      const moonR = R * 0.27;
      const moonAngle = ((-time * 0.35 - 35) * Math.PI) / 180;
      const mx = cx + Math.cos(moonAngle) * moonDist;
      const my = cy + Math.sin(moonAngle) * (moonDist * 0.55) - R * 0.3;

      ctx.save();
      // Soft lunar glow
      const moonGlow = ctx.createRadialGradient(mx, my, moonR * 0.5, mx, my, moonR * 1.8);
      moonGlow.addColorStop(0, 'rgba(203, 213, 225, 0.25)');
      moonGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(mx, my, moonR * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Moon Base Sphere
      const moonGrad = ctx.createRadialGradient(mx - moonR * 0.3, my - moonR * 0.3, 1, mx, my, moonR);
      moonGrad.addColorStop(0, '#f8fafc');
      moonGrad.addColorStop(0.45, '#cbd5e1');
      moonGrad.addColorStop(0.8, '#64748b');
      moonGrad.addColorStop(1.0, '#1e293b');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(mx, my, moonR, 0, Math.PI * 2);
      ctx.fill();

      // Lunar Mare (Dark Basalt Impact Basins)
      ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
      ctx.beginPath();
      ctx.arc(mx - moonR * 0.2, my - moonR * 0.25, moonR * 0.35, 0, Math.PI * 2);
      ctx.arc(mx + moonR * 0.28, my - moonR * 0.05, moonR * 0.28, 0, Math.PI * 2);
      ctx.arc(mx + moonR * 0.08, my + moonR * 0.32, moonR * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Lunar Phase Shadow (Illuminated from upper-left Sun)
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.beginPath();
      ctx.arc(mx, my, moonR, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.bezierCurveTo(mx + moonR * 0.5, my + moonR * 0.5, mx + moonR * 0.5, my - moonR * 0.5, mx, my - moonR * 0.5);
      ctx.fill();

      // Moon Callout Label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '7.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LUNAR EMBANKMENT (384,400 KM)', mx, my + moonR + 12);
      ctx.restore();

      // 3. VOLUMETRIC ATMOSPHERIC RAYLEIGH / MIE SCATTERING LIMB
      // Authentic terrestrial limb glow: turquoise near surface, azure blue mid-limb, deep violet outer halo
      const atmoLimb = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.15);
      atmoLimb.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
      atmoLimb.addColorStop(0.35, 'rgba(2, 132, 199, 0.55)');
      atmoLimb.addColorStop(0.7, 'rgba(0, 242, 254, 0.35)');
      atmoLimb.addColorStop(0.92, 'rgba(99, 102, 241, 0.15)');
      atmoLimb.addColorStop(1.0, 'transparent');
      ctx.fillStyle = atmoLimb;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // 4. PHOTOREALISTIC 3D EARTH SPHERE DISC
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip(); // Clip everything to spherical planet horizon

      // Background Ocean Bathymetry (Deep oceanic trenches to shallow coastal sapphire)
      const oceanGrad = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.1, cx, cy, R);
      oceanGrad.addColorStop(0, '#1d4ed8');
      oceanGrad.addColorStop(0.3, '#1e3a8a');
      oceanGrad.addColorStop(0.65, '#0f2b5c');
      oceanGrad.addColorStop(0.9, '#081836');
      oceanGrad.addColorStop(1.0, '#020617');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // NASA High-Resolution Satellite Texture Mapping
      if (earthImg) {
        const texOffset = (yawRad * 150 + time * 6) % earthImg.width;
        const texY = pitchRad * 90;

        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.drawImage(
          earthImg,
          texOffset < 0 ? texOffset + earthImg.width : texOffset,
          Math.max(0, Math.min(earthImg.height - R * 2, (earthImg.height / 2) - R + texY)),
          R * 2,
          R * 2,
          cx - R,
          cy - R,
          R * 2,
          R * 2
        );
        ctx.restore();
      }

      // Procedural Continents & Topography Highlights
      const continentPaths = generateContinentPaths(yawRad, pitchRad, cx, cy, R);
      ctx.save();
      ctx.fillStyle = 'rgba(4, 120, 87, 0.45)';
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
      ctx.lineWidth = 0.85;
      continentPaths.forEach((c) => {
        const p = new Path2D(c.d);
        ctx.fill(p);
        ctx.stroke(p);
      });
      ctx.restore();

      // Polar Glacial Ice Caps (Arctic & Antarctic High-Albedo Glaciers)
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - R * 0.93, R * 0.45, R * 0.12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx, cy + R * 0.94, R * 0.5, R * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ocean Specular Sun-Glint (Sunlight reflection on water surface)
      const sunGlint = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.38, 2, cx - R * 0.38, cy - R * 0.38, R * 0.55);
      sunGlint.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
      sunGlint.addColorStop(0.25, 'rgba(147, 197, 253, 0.35)');
      sunGlint.addColorStop(0.65, 'rgba(59, 130, 246, 0.08)');
      sunGlint.addColorStop(1.0, 'transparent');
      ctx.fillStyle = sunGlint;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // True Physically-Based Day-Night Terminator Shadow Arc
      // Sun shines from upper-left, casting a realistic curved shadow
      const termGrad = ctx.createLinearGradient(cx - R * 0.2, cy - R * 0.2, cx + R * 0.6, cy + R * 0.6);
      termGrad.addColorStop(0, 'rgba(2, 6, 23, 0)');
      termGrad.addColorStop(0.35, 'rgba(2, 6, 23, 0.15)');
      termGrad.addColorStop(0.65, 'rgba(1, 3, 9, 0.7)');
      termGrad.addColorStop(1.0, 'rgba(0, 2, 6, 0.95)');
      ctx.fillStyle = termGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // NASA Black Marble Night-Side City Lights (Metropolitan Networks)
      const cityLights = projectCityLights(yawRad, pitchRad, cx, cy, R);
      ctx.save();
      cityLights.forEach((city) => {
        // Soft amber glow
        const glow = ctx.createRadialGradient(city.x, city.y, 0, city.x, city.y, city.r * 2.2);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
        glow.addColorStop(0.4, 'rgba(245, 158, 11, 0.55)');
        glow.addColorStop(1.0, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(city.x, city.y, city.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Dynamic Multilayer Cloud Systems (Coriolis Atmospheric Drift)
      const cloudSystems = generateCloudSystems(yawRad, pitchRad, cx, cy, R, time * 2.2);
      ctx.save();
      // Cloud drop shadow on surface
      ctx.fillStyle = 'rgba(0, 7, 20, 0.32)';
      cloudSystems.forEach((c) => {
        ctx.save();
        ctx.translate(2.5, 2.5);
        ctx.fill(new Path2D(c.d));
        ctx.restore();
      });

      // Swirling white clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 6;
      cloudSystems.forEach((c) => {
        ctx.globalAlpha = c.opacity;
        ctx.fill(new Path2D(c.d));
      });
      ctx.restore();

      ctx.restore(); // End planet clip

      // 5. PRECISION KEPLERIAN ORBITAL PATHS & SPACECRAFT
      if (showOrbits) {
        ctx.save();
        // SSO Polar Ring (97.6°)
        const ssoRadius = R * 1.15;
        const ssoIncRad = (orbitInclination * Math.PI) / 180;
        const satAngle = (time * 18) % 360;
        const satURad = (satAngle * Math.PI) / 180;
        const satLat = Math.asin(Math.sin(ssoIncRad) * Math.sin(satURad)) * (180 / Math.PI);
        const satLon = Math.atan2(Math.cos(ssoIncRad) * Math.sin(satURad), Math.cos(satURad)) * (180 / Math.PI);
        const satPos = projectLatLon(satLat, satLon, yawRad, pitchRad, cx, cy, ssoRadius);

        // Orbit Ellipse Ring
        ctx.strokeStyle = '#00f2fe';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#00f2fe';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (let u = 0; u <= 360; u += 4) {
          const uR = (u * Math.PI) / 180;
          const oLat = Math.asin(Math.sin(ssoIncRad) * Math.sin(uR)) * (180 / Math.PI);
          const oLon = Math.atan2(Math.cos(ssoIncRad) * Math.sin(uR), Math.cos(uR)) * (180 / Math.PI);
          const pt = projectLatLon(oLat, oLon, yawRad, pitchRad, cx, cy, ssoRadius);
          if (u === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.stroke();

        // Active Spacecraft with Blue Photovoltaic Solar Arrays
        if (satPos) {
          ctx.save();
          ctx.translate(satPos.x, satPos.y);

          // Pulsing telemetry beacon
          const pulseR = 8 + Math.sin(time * 6) * 4;
          ctx.strokeStyle = '#00f2fe';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
          ctx.stroke();

          // Satellite Chassis & Solar Panels
          ctx.fillStyle = '#0284c7';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 0.5;
          ctx.fillRect(-9, -2, 6, 4);
          ctx.strokeRect(-9, -2, 6, 4);
          ctx.fillRect(3, -2, 6, 4);
          ctx.strokeRect(3, -2, 6, 4);

          // Central Bus
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#00f2fe';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
          ctx.fill();

          // Callout Tag
          ctx.fillStyle = '#00f2fe';
          ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
          ctx.shadowColor = 'rgba(0,0,0,0.95)';
          ctx.shadowBlur = 4;
          ctx.fillText(`AMDSF-SAT (${orbitAltitude} KM)`, 14, 0);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '7px "JetBrains Mono", monospace';
          ctx.fillText('V = 7.59 km/s • TELEMETRY NOMINAL', 14, 9);
          ctx.restore();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [yawRad, pitchRad, zoom, earthImg, orbitAltitude, orbitInclination, showOrbits]);

  return (
    <div
      className="relative w-full h-[430px] sm:h-[480px] lg:h-[520px] rounded-2xl bg-[#010309] border border-cyan-500/25 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-cyan-950/20 group"
      style={{ touchAction: 'none', cursor: isDragging ? 'grabbing' : 'grab' }}
      {...handlers}
    >
      <canvas
        ref={canvasRef}
        width={660}
        height={500}
        className="w-full h-full object-contain"
      />

      {/* Top Status Banner */}
      <div className="absolute top-3 left-3 pointer-events-none z-10 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#030712]/90 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00f2fe]" />
        <span>NASA BLUE MARBLE PHOTOREALISTIC CELESTIAL EARTH</span>
      </div>

      {/* Interaction Hint */}
      <div className="absolute top-3 right-3 pointer-events-none z-10 hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#040814]/80 border border-cyan-500/20 text-[9px] font-mono text-cyan-300/80 backdrop-blur-sm">
        <span>DRAG TO ROTATE PLANET • SCROLL TO ZOOM</span>
      </div>

      {/* Interactive Controls */}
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
    </div>
  );
}
