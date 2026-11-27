import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  Rocket,
  Gauge,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Layers,
  Zap,
  Target,
  Shield,
  Activity,
  Compass
} from 'lucide-react';
import { playClick } from '../utils/spaceAudio';

import earthDayUrl from '../assets/textures/earth_atmos_2048.jpg';
import earthCloudsUrl from '../assets/textures/earth_clouds_1024.png';
import earthLightsUrl from '../assets/textures/earth_lights_2048.png';
import earthSpecularUrl from '../assets/textures/earth_specular_2048.jpg';

// Launch Staging Key Milestones
const LAUNCH_STAGES = [
  { id: 'LIFTOFF', name: 'T+00:00 Liftoff', altKm: 0, velKmS: 0.0, status: 'IGNITION & LIFTOFF' },
  { id: 'MECO', name: 'T+02:14 Booster MECO', altKm: 68, velKmS: 2.38, status: 'STAGE 1 BURNOUT & SEPARATION' },
  { id: 'FAIRING', name: 'T+03:32 Fairing Jettison', altKm: 115, velKmS: 3.45, status: 'PAYLOAD FAIRING SEPARATION' },
  { id: 'SECO', name: 'T+08:45 Stage 2 SECO', altKm: 550, velKmS: 7.59, status: 'ORBITAL INSERTION CONFIRMED' },
];

/**
 * ThreeFeasibilityGlobe
 * Ultra-Photorealistic 3D WebGL Propulsion & Launch Staging Simulator:
 * - NASA Blue & Black Marble Earth with Rayleigh Scattering limb and 3D clouds
 * - 3D Ascending Launch Trajectory Curve from launch pad (SHAR / KSC) to 550 km SSO
 * - 3D Van Allen Radiation Belts (Inner Proton Torus & Outer Electron Torus)
 * - Stage Separation Burn Markers & Orbital Velocity Vector (v = 7.59 km/s)
 * - Animated Ascent Booster with dynamic rocket exhaust plume
 * - Smooth multi-touch & mouse drag rotation with momentum, wheel zoom, and auto-rotation
 */
export default function ThreeFeasibilityGlobe({
  mission = {},
  feasibility = {},
  height = '520px',
}) {
  const mountRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showRadiationBelts, setShowRadiationBelts] = useState(true);
  const [selectedMilestone, setSelectedMilestone] = useState(null);

  // References
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const earthMeshRef = useRef(null);
  const cloudsMeshRef = useRef(null);
  const rocketGroupRef = useRef(null);
  const exhaustPlumeRef = useRef(null);
  const innerBeltRef = useRef(null);
  const outerBeltRef = useRef(null);

  // Interaction
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const momentumRef = useRef({ x: 0.0012, y: 0 });
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  const altKm = mission?.orbit?.altitude_km || 550;
  const incDeg = mission?.orbit?.inclination_deg || 97.6;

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
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. 3D DEEP SPACE STARFIELD
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 2500;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = THREE.MathUtils.randFloat(75, 210);
      const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const phi = THREE.MathUtils.randFloat(0, Math.PI);

      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = radius * Math.cos(phi);

      const type = Math.random();
      if (type > 0.88) {
        starColors[i * 3] = 0.72;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 1.0;
      } else if (type > 0.7) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.95;
        starColors[i * 3 + 2] = 0.75;
      } else {
        starColors[i * 3] = 0.95;
        starColors[i * 3 + 1] = 0.98;
        starColors[i * 3 + 2] = 1.0;
      }
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMaterial = new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, opacity: 0.85 });
    scene.add(new THREE.Points(starGeometry, starMaterial));

    // 4. TEXTURE LOADING & EARTH SHADER
    const textureLoader = new THREE.TextureLoader();
    const dayTex = textureLoader.load(earthDayUrl);
    const nightTex = textureLoader.load(earthLightsUrl);
    const specTex = textureLoader.load(earthSpecularUrl);
    const cloudsTex = textureLoader.load(earthCloudsUrl);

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

    // Clouds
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

    // Atmospheric Rayleigh Limb Glow (FrontSide, Clamp-Safe, No NaN!)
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

    // 5. 3D VAN ALLEN RADIATION BELTS (Toruses surrounding Earth)
    // Inner Proton Belt (Dense pink/magenta torus: 1.45 Earth radii)
    const innerBeltGeo = new THREE.TorusGeometry(1.42, 0.16, 16, 64);
    const innerBeltMat = new THREE.MeshBasicMaterial({
      color: 0xec4899,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
    });
    const innerBelt = new THREE.Mesh(innerBeltGeo, innerBeltMat);
    innerBelt.rotation.x = Math.PI * 0.5;
    scene.add(innerBelt);
    innerBeltRef.current = innerBelt;

    // Outer Electron Belt (Broad violet torus: 2.1 Earth radii)
    const outerBeltGeo = new THREE.TorusGeometry(2.05, 0.32, 16, 64);
    const outerBeltMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
    });
    const outerBelt = new THREE.Mesh(outerBeltGeo, outerBeltMat);
    outerBelt.rotation.x = Math.PI * 0.5;
    scene.add(outerBelt);
    outerBeltRef.current = outerBelt;

    // 6. LAUNCH SITE MARKER (Satish Dhawan Space Centre Sriharikota: 13.72° N, 80.23° E)
    const lLatRad = (13.72 * Math.PI) / 180;
    const lLonRad = (80.23 * Math.PI) / 180;
    const lx = Math.cos(lLatRad) * Math.sin(lLonRad) * 1.01;
    const ly = Math.sin(lLatRad) * 1.01;
    const lz = Math.cos(lLatRad) * Math.cos(lLonRad) * 1.01;

    const launchGroup = new THREE.Group();
    launchGroup.position.set(lx, ly, lz);
    launchGroup.lookAt(lx * 2, ly * 2, lz * 2);

    const padRing = new THREE.RingGeometry(0.02, 0.045, 24);
    const padMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });
    launchGroup.add(new THREE.Mesh(padRing, padMat));
    earthMesh.add(launchGroup);

    // 7. 3D ASCENDING LAUNCH TRAJECTORY (From Pad to 550 km SSO Injection)
    const satAltNormalized = 1.0 + (altKm / 4200);
    const incRad = (incDeg * Math.PI) / 180;

    const ascentPoints = [];
    const ascentCount = 60;
    for (let a = 0; a <= ascentCount; a++) {
      const prog = a / ascentCount;
      const r = 1.0 + prog * (satAltNormalized - 1.0);
      const angle = (prog * 90) * (Math.PI / 180);
      const x = r * Math.cos(angle);
      const y = r * Math.sin(angle) * Math.sin(incRad);
      const z = r * Math.sin(angle) * Math.cos(incRad);
      ascentPoints.push(new THREE.Vector3(x, y, z));
    }

    const ascentGeo = new THREE.BufferGeometry().setFromPoints(ascentPoints);
    const ascentMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, linewidth: 2.2 });
    const ascentLine = new THREE.Line(ascentGeo, ascentMat);
    scene.add(ascentLine);

    // Final Stable Orbit Ring
    const orbitPoints = [];
    for (let u = 0; u <= 360; u += 3) {
      const uR = (u * Math.PI) / 180;
      const x = satAltNormalized * Math.cos(uR);
      const y = satAltNormalized * Math.sin(uR) * Math.sin(incRad);
      const z = satAltNormalized * Math.sin(uR) * Math.cos(incRad);
      orbitPoints.push(new THREE.Vector3(x, y, z));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitMat = new THREE.LineBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.75 });
    scene.add(new THREE.Line(orbitGeo, orbitMat));

    // 8. ANIMATED ASCENT ROCKET VEHICLE (Multi-Stage Rocket with Plume)
    const rocketGroup = new THREE.Group();
    // Rocket Body
    const rBodyGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.08, 16);
    const rBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const rBodyMesh = new THREE.Mesh(rBodyGeo, rBodyMat);
    rBodyMesh.rotation.x = Math.PI * 0.5;
    rocketGroup.add(rBodyMesh);

    // Payload Fairing Cone
    const fairingGeo = new THREE.ConeGeometry(0.015, 0.035, 16);
    const fairingMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    const fairingMesh = new THREE.Mesh(fairingGeo, fairingMat);
    fairingMesh.position.z = 0.055;
    fairingMesh.rotation.x = Math.PI * 0.5;
    rocketGroup.add(fairingMesh);

    // Fiery Exhaust Plume
    const plumeGeo = new THREE.ConeGeometry(0.02, 0.065, 16);
    plumeGeo.rotateX(-Math.PI * 0.5);
    const plumeMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const plumeMesh = new THREE.Mesh(plumeGeo, plumeMat);
    plumeMesh.position.z = -0.065;
    rocketGroup.add(plumeMesh);
    exhaustPlumeRef.current = plumeMesh;

    scene.add(rocketGroup);
    rocketGroupRef.current = rocketGroup;

    // 9. LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirLight.position.set(6, 3, 6);
    scene.add(dirLight);

    earthMesh.rotation.y = -1.35;
    earthMesh.rotation.x = 0.22;
    cloudsMesh.rotation.y = -1.35;

    // 10. RENDER LOOP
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
          earthMeshRef.current.rotation.y += 0.0016;
        }

        momentumRef.current.x *= 0.95;
        momentumRef.current.y *= 0.95;

        if (cloudsMeshRef.current) {
          cloudsMeshRef.current.rotation.y = earthMeshRef.current.rotation.y + elapsedTime * 0.0022;
          cloudsMeshRef.current.rotation.x = earthMeshRef.current.rotation.x;
        }
      }

      // Rocket Ascent Cycle
      const ascentCycle = (elapsedTime * 0.18) % 1.0;
      const idx = Math.min(ascentCount - 1, Math.floor(ascentCycle * ascentCount));
      const currPt = ascentPoints[idx];
      const nextPt = ascentPoints[Math.min(ascentCount - 1, idx + 1)];

      if (rocketGroupRef.current && currPt && nextPt) {
        rocketGroupRef.current.position.copy(currPt);
        rocketGroupRef.current.lookAt(nextPt);

        // Exhaust flicker
        if (exhaustPlumeRef.current) {
          const flicker = 1.0 + Math.sin(elapsedTime * 35) * 0.25;
          exhaustPlumeRef.current.scale.set(flicker, flicker, flicker * 1.2);
        }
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
  }, [altKm, incDeg]);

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
    if (earthMeshRef.current) earthMeshRef.current.rotation.set(0.22, -1.35, 0);
    momentumRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      className="relative w-full rounded-2xl bg-[#020510] border border-purple-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-purple-950/20 group"
      style={{ height, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* TOP SCIENTIFIC HUD OVERLAY */}
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 border border-purple-500/35 text-[10px] font-mono text-purple-300 backdrop-blur-md shadow-lg">
        <Rocket className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
        <span className="font-bold tracking-wider uppercase">
          LAUNCH PROPULSION TRAJECTORY • v = 7.59 KM/S
        </span>
      </div>

      {/* VAN ALLEN BELT TOGGLE (Bottom Left) */}
      <div className="absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {LAUNCH_STAGES.map((stg) => (
          <button
            key={stg.id}
            type="button"
            onClick={() => {
              playClick();
              setSelectedMilestone(selectedMilestone?.id === stg.id ? null : stg);
            }}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
              selectedMilestone?.id === stg.id
                ? 'bg-purple-950/80 border-purple-400 text-purple-200 font-bold'
                : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
          >
            <Gauge className="w-3 h-3 text-purple-400" />
            <span>{stg.id}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            playClick();
            setAutoRotate(!autoRotate);
          }}
          className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
            autoRotate
              ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
              : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
          }`}
        >
          {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>SPIN</span>
        </button>
      </div>

      {/* SELECTED STAGING TELEMETRY CARD */}
      {selectedMilestone && (
        <div className="absolute top-14 left-4 z-20 w-80 p-4 rounded-xl bg-black/95 border border-purple-500/50 font-mono text-xs text-slate-200 backdrop-blur-xl shadow-2xl space-y-2.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-400" />
              <span className="font-bold text-purple-300">{selectedMilestone.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMilestone(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <span className="text-slate-400">Milestone Event:</span>
            <span className="text-emerald-400 text-right font-bold">{selectedMilestone.status}</span>
            <span className="text-slate-400">Altitude:</span>
            <span className="text-white text-right">{selectedMilestone.altKm} km</span>
            <span className="text-slate-400">Inertial Velocity:</span>
            <span className="text-amber-300 text-right font-bold">{selectedMilestone.velKmS} km/s</span>
            <span className="text-slate-400">Target SSO Injection:</span>
            <span className="text-white text-right">{altKm} km / {incDeg}°</span>
          </div>
        </div>
      )}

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
          title="Reset View"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
