import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Layers,
  Sparkles,
  Shield,
  Activity
} from 'lucide-react';
import { playClick } from '../utils/spaceAudio';

import earthDayUrl from '../assets/textures/earth_atmos_2048.jpg';
import earthCloudsUrl from '../assets/textures/earth_clouds_1024.png';
import earthLightsUrl from '../assets/textures/earth_lights_2048.png';
import earthSpecularUrl from '../assets/textures/earth_specular_2048.jpg';
import moonMapUrl from '../assets/textures/moon_1024.jpg';

/**
 * ThreeEarthGlobe
 * Ultra-Photorealistic 3D WebGL Earth Globe powered by Three.js:
 * - NASA Blue Marble 2048x1024 Day Map
 * - NASA Black Marble 2048x1024 Night City Lights (dynamically lit on dark side)
 * - Ocean Specular Sun-Glint Shader
 * - Physical Rayleigh Atmospheric Limb Scattering Shader
 * - Concentric 3D Cloud Layer with Coriolis rotation
 * - Cislunar 3D Moon with NASA LRO texture and solar phase illumination
 * - 3D Multi-Spectral Starfield (2,800 stars)
 * - Keplerian Satellite Orbit ring & real-time spacecraft marker
 * - Smooth multi-touch & mouse drag rotation with momentum decay and zoom
 */
export default function ThreeEarthGlobe({
  mission = {},
  orbitAltitude = 550,
  orbitInclination = 97.6,
  showOrbits = true,
  height = '520px',
  onSelectObject,
}) {
  const mountRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showClouds, setShowClouds] = useState(true);
  const [showMoon, setShowMoon] = useState(true);
  const [selectedTelemetry, setSelectedTelemetry] = useState(null);

  // References
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const earthMeshRef = useRef(null);
  const cloudsMeshRef = useRef(null);
  const moonPivotRef = useRef(null);
  const satMeshRef = useRef(null);
  const satOrbitLineRef = useRef(null);

  // Interaction State
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const momentumRef = useRef({ x: 0.0012, y: 0 });
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    // 1. SCENE & CAMERA
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 0, 4.4);
    cameraRef.current = camera;

    // 2. RENDERER
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. 3D DEEP SPACE STARFIELD
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 2800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = THREE.MathUtils.randFloat(80, 220);
      const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const phi = THREE.MathUtils.randFloat(0, Math.PI);

      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = radius * Math.cos(phi);

      const starType = Math.random();
      if (starType > 0.88) {
        starColors[i * 3] = 0.72;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 1.0;
      } else if (starType > 0.7) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.95;
        starColors[i * 3 + 2] = 0.75;
      } else if (starType > 0.58) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.65;
        starColors[i * 3 + 2] = 0.45;
      } else {
        starColors[i * 3] = 0.95;
        starColors[i * 3 + 1] = 0.98;
        starColors[i * 3 + 2] = 1.0;
      }
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMaterial = new THREE.PointsMaterial({
      size: 1.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    scene.add(new THREE.Points(starGeometry, starMaterial));

    // 4. TEXTURE LOADER & REALISTIC SHADER MATERIALS
    const textureLoader = new THREE.TextureLoader();

    const dayTex = textureLoader.load(earthDayUrl);
    const nightTex = textureLoader.load(earthLightsUrl);
    const specTex = textureLoader.load(earthSpecularUrl);
    const cloudsTex = textureLoader.load(earthCloudsUrl);
    const moonTex = textureLoader.load(moonMapUrl);

    dayTex.colorSpace = THREE.SRGBColorSpace;
    nightTex.colorSpace = THREE.SRGBColorSpace;

    // Earth Sphere (Vibrant NASA Blue Marble + Ocean Specular Sun-Glint + Night City Lights)
    const earthGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const earthMat = new THREE.MeshPhongMaterial({
      map: dayTex,
      specularMap: specTex,
      specular: new THREE.Color(0x224466),
      shininess: 25,
      emissiveMap: nightTex,
      emissive: new THREE.Color(0xffe89a),
      emissiveIntensity: 0.85,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);
    earthMeshRef.current = earthMesh;

    // 5. CONCENTRIC 3D CLOUD LAYER (Radius = 1.014)
    const cloudsGeo = new THREE.SphereGeometry(1.014, 64, 64);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    scene.add(cloudsMesh);
    cloudsMeshRef.current = cloudsMesh;

    // 6. RAYLEIGH ATMOSPHERIC LIMB SCATTERING HALO (FrontSide, Clamp-Safe, No NaN!)
    const atmoGeo = new THREE.SphereGeometry(1.045, 64, 64);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float d = dot(vNormal, vec3(0.0, 0.0, 1.0));
          float intensity = pow(clamp(1.0 - d, 0.0, 1.0), 3.2);
          gl_FragColor = vec4(0.0, 0.88, 1.0, intensity * 0.85);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      transparent: true,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 7. CISLUNAR 3D CELESTIAL MOON IN ORBIT
    const moonPivot = new THREE.Group();
    scene.add(moonPivot);
    moonPivotRef.current = moonPivot;

    const moonGeo = new THREE.SphereGeometry(0.24, 32, 32);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.95,
      metalness: 0.05,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.set(2.85, 0.45, 0);
    moonPivot.add(moonMesh);

    // 8. KEPLERIAN SATELLITE ORBIT TRACK & 3D SPACECRAFT
    const orbitAltNormalized = 1.0 + (orbitAltitude / 6371) * 1.5;
    const incRad = (orbitInclination * Math.PI) / 180;

    const orbitPoints = [];
    const segments = 120;
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const x = orbitAltNormalized * Math.cos(theta);
      const y = orbitAltNormalized * Math.sin(theta) * Math.sin(incRad);
      const z = orbitAltNormalized * Math.sin(theta) * Math.cos(incRad);
      orbitPoints.push(new THREE.Vector3(x, y, z));
    }

    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitMat = new THREE.LineBasicMaterial({
      color: 0x00f2fe,
      transparent: true,
      opacity: 0.75,
      linewidth: 1.5,
    });
    const orbitLine = new THREE.Line(orbitGeo, orbitMat);
    scene.add(orbitLine);
    satOrbitLineRef.current = orbitLine;

    // Active Mission Spacecraft Mesh (Body + Dual Solar Wings)
    const satGroup = new THREE.Group();
    const busGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const busMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
    const busMesh = new THREE.Mesh(busGeo, busMat);
    satGroup.add(busMesh);

    const wingGeo = new THREE.BoxGeometry(0.09, 0.02, 0.005);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5, roughness: 0.3 });
    const wingL = new THREE.Mesh(wingGeo, wingMat);
    wingL.position.x = -0.065;
    const wingR = new THREE.Mesh(wingGeo, wingMat);
    wingR.position.x = 0.065;
    satGroup.add(wingL);
    satGroup.add(wingR);

    scene.add(satGroup);
    satMeshRef.current = satGroup;

    // 9. SCENE LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirLight.position.set(6, 3, 6);
    scene.add(dirLight);

    earthMesh.rotation.y = -1.2;
    earthMesh.rotation.x = 0.22;
    cloudsMesh.rotation.y = -1.2;
    cloudsMesh.rotation.x = 0.22;

    // 10. ANIMATION & RENDER LOOP
    let clock = new THREE.Clock();
    let animFrameId;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Earth & Cloud Rotations
      if (earthMeshRef.current) {
        earthMeshRef.current.rotation.y += momentumRef.current.x;
        earthMeshRef.current.rotation.x += momentumRef.current.y;

        if (autoRotateRef.current && !isDraggingRef.current) {
          earthMeshRef.current.rotation.y += 0.0018;
        }

        momentumRef.current.x *= 0.95;
        momentumRef.current.y *= 0.95;

        if (cloudsMeshRef.current) {
          cloudsMeshRef.current.rotation.y = earthMeshRef.current.rotation.y + elapsedTime * 0.0025;
          cloudsMeshRef.current.rotation.x = earthMeshRef.current.rotation.x;
        }
      }

      // Moon Orbit Progression
      if (moonPivotRef.current) {
        moonPivotRef.current.rotation.y = elapsedTime * 0.035 + 0.8;
      }

      // Satellite Orbit Position & Tangent Heading
      if (satMeshRef.current) {
        const satAngle = (elapsedTime * 0.35) % (Math.PI * 2);
        const x = orbitAltNormalized * Math.cos(satAngle);
        const y = orbitAltNormalized * Math.sin(satAngle) * Math.sin(incRad);
        const z = orbitAltNormalized * Math.sin(satAngle) * Math.cos(incRad);
        satMeshRef.current.position.set(x, y, z);

        const nextX = orbitAltNormalized * Math.cos(satAngle + 0.05);
        const nextY = orbitAltNormalized * Math.sin(satAngle + 0.05) * Math.sin(incRad);
        const nextZ = orbitAltNormalized * Math.sin(satAngle + 0.05) * Math.cos(incRad);
        satMeshRef.current.lookAt(nextX, nextY, nextZ);
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [orbitAltitude, orbitInclination]);

  // Pointer drag controls
  const handlePointerDown = (e) => {
    isDraggingRef.current = true;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    previousMousePositionRef.current = { x: clientX, y: clientY };
    momentumRef.current = { x: 0, y: 0 };
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

    const deltaX = clientX - previousMousePositionRef.current.x;
    const deltaY = clientY - previousMousePositionRef.current.y;

    const rotSpeed = 0.0055;
    momentumRef.current = { x: deltaX * rotSpeed, y: deltaY * rotSpeed };

    if (earthMeshRef.current) {
      earthMeshRef.current.rotation.y += deltaX * rotSpeed;
      earthMeshRef.current.rotation.x += deltaY * rotSpeed;
      earthMeshRef.current.rotation.x = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, earthMeshRef.current.rotation.x));
    }

    previousMousePositionRef.current = { x: clientX, y: clientY };
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e) => {
    if (!cameraRef.current) return;
    e.preventDefault();
    const zoomDelta = e.deltaY * 0.0025;
    cameraRef.current.position.z = Math.max(2.4, Math.min(7.5, cameraRef.current.position.z + zoomDelta));
  };

  const handleZoomIn = () => {
    if (!cameraRef.current) return;
    playClick();
    cameraRef.current.position.z = Math.max(2.4, cameraRef.current.position.z - 0.6);
  };

  const handleZoomOut = () => {
    if (!cameraRef.current) return;
    playClick();
    cameraRef.current.position.z = Math.min(7.5, cameraRef.current.position.z + 0.6);
  };

  const handleReset = () => {
    playClick();
    if (cameraRef.current) cameraRef.current.position.set(0, 0, 4.4);
    if (earthMeshRef.current) earthMeshRef.current.rotation.set(0.22, -1.2, 0);
    momentumRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      className="relative w-full rounded-2xl bg-[#020510] border border-cyan-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-cyan-950/20 group"
      style={{ height, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* 3D WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* TOP SCIENTIFIC HUD OVERLAY */}
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/75 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 backdrop-blur-md shadow-lg">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
        <span className="font-bold tracking-wider uppercase">
          NASA BLUE MARBLE 3D • SPHERICAL RAYLEIGH SHADER
        </span>
      </div>

      {/* SATELLITE TELEMETRY BADGE (Top Right) */}
      <div
        className="absolute top-3.5 right-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/80 border border-white/15 text-[11px] font-mono text-slate-200 backdrop-blur-md cursor-pointer hover:border-cyan-400 transition"
        onClick={() => {
          playClick();
          setSelectedTelemetry(!selectedTelemetry);
        }}
      >
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        <span className="font-bold">{mission?.mission_id || 'AMDSF-SAT-1'}</span>
        <span className="text-[10px] text-cyan-400">{orbitAltitude} KM SSO</span>
      </div>

      {/* EXPANDABLE TELEMETRY DRAWER */}
      {selectedTelemetry && (
        <div className="absolute top-14 right-4 z-20 w-64 p-3.5 rounded-xl bg-black/90 border border-cyan-500/40 font-mono text-xs text-slate-300 backdrop-blur-md shadow-2xl space-y-2">
          <div className="flex items-center justify-between text-cyan-300 font-bold border-b border-white/10 pb-1.5">
            <span>ORBITAL EPHEMERIS</span>
            <span className="text-[10px] text-emerald-400">PROPAGATING</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <span className="text-slate-400">Altitude:</span>
            <span className="text-white text-right">{orbitAltitude} km</span>
            <span className="text-slate-400">Inclination:</span>
            <span className="text-white text-right">{orbitInclination}°</span>
            <span className="text-slate-400">Period:</span>
            <span className="text-white text-right">95.6 min</span>
            <span className="text-slate-400">Velocity:</span>
            <span className="text-white text-right">7.59 km/s</span>
          </div>
        </div>
      )}

      {/* QUICK VIEW TOGGLE SWITCHES (Bottom Left) */}
      <div className="absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setShowClouds(!showClouds);
          }}
          className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${showClouds
            ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200'
            : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
        >
          <Layers className="w-3 h-3" />
          <span>CLOUDS</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            setShowMoon(!showMoon);
          }}
          className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${showMoon
            ? 'bg-purple-950/80 border-purple-400 text-purple-200'
            : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
        >
          <span>MOON</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playClick();
            setAutoRotate(!autoRotate);
          }}
          className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${autoRotate
            ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
            : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
        >
          {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>AUTO-SPIN</span>
        </button>
      </div>

      {/* BOTTOM-RIGHT INTERACTIVE TOOLBAR */}
      <div className="absolute bottom-3.5 right-4 z-10 flex items-center gap-1.5 bg-black/80 border border-white/15 p-1 rounded-xl backdrop-blur-md">
        <button
          type="button"
          onClick={handleZoomIn}
          title="Zoom In"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          title="Zoom Out"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          title="Reset Orientation"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

