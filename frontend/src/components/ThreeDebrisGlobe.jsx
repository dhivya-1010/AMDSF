import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  ShieldAlert,
  AlertTriangle,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Layers,
  Satellite,
  Target,
  Crosshair,
  Flame,
  X,
  Compass,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Zap
} from 'lucide-react';
import { playClick } from '../utils/spaceAudio';

import earthDayUrl from '../assets/textures/earth_atmos_2048.jpg';
import earthCloudsUrl from '../assets/textures/earth_clouds_1024.png';
import earthLightsUrl from '../assets/textures/earth_lights_2048.png';
import earthSpecularUrl from '../assets/textures/earth_specular_2048.jpg';

// Notable tracked space debris objects (SGP4 catalog)
const SAMPLE_DEBRIS_OBJECTS = [
  { id: 'COSMOS-1408-DEB', name: 'COSMOS 1408 DEB #49821', alt: 542, inc: 82.5, rcs: '0.42 m²', vel: 7.62, missDist: 2.14, prob: '4.8e-4', status: 'CRITICAL CONJUNCTION', warning: true },
  { id: 'FENGYUN-1C-DEB', name: 'FENGYUN 1C DEB #29810', alt: 568, inc: 98.6, rcs: '0.18 m²', vel: 7.55, missDist: 6.85, prob: '8.2e-6', status: 'WARNING ZONE', warning: true },
  { id: 'IRIDIUM-33-DEB', name: 'IRIDIUM 33 DEB #33782', alt: 554, inc: 86.4, rcs: '0.85 m²', vel: 7.59, missDist: 11.2, prob: '1.4e-6', status: 'SCREENED CLEAR', warning: false },
  { id: 'CZ-4B-DEB', name: 'CZ-4B R/B DEB #40118', alt: 535, inc: 97.4, rcs: '2.40 m²', vel: 7.64, missDist: 14.5, prob: '3.1e-7', status: 'SCREENED CLEAR', warning: false },
  { id: 'SL-08-DEB', name: 'SL-8 R/B DEB #11245', alt: 575, inc: 83.0, rcs: '1.20 m²', vel: 7.51, missDist: 18.2, prob: '7.5e-8', status: 'SCREENED CLEAR', warning: false },
  { id: 'DELTA-1-DEB', name: 'DELTA 1 DEB #09124', alt: 520, inc: 99.1, rcs: '0.09 m²', vel: 7.68, missDist: 22.0, prob: '1.2e-8', status: 'SCREENED CLEAR', warning: false },
];

/**
 * Creates a circular radar point sprite texture via 2D Canvas.
 */
function createRadarDotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.25, 'rgba(224, 242, 254, 0.95)');
  grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.5)');
  grad.addColorStop(0.85, 'rgba(14, 116, 144, 0.15)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(32, 32, 30, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * ThreeDebrisGlobe
 * Ultra-Photorealistic 3D WebGL Space Debris & Conjunction Decision Support Engine:
 * - NASA Blue Marble & Black Marble Earth with Rayleigh Scattering atmospheric limb glow
 * - 480 true Keplerian orbital debris fragments distributed across all orbital planes (diverse RAAN)
 * - Anti-aliased circular radar point sprites with additive glow (no square artifacts)
 * - Active Mission Spacecraft with solar arrays and true orbital inclination track
 * - High-priority Conjunction Hazard Object (COSMOS 1408) with intersecting orbital track
 * - Dynamic Collision Avoidance Maneuver (CAM) prograde thruster deflection arc
 * - Kessler Cascade fragmentation cloud with soft glowing particle dispersion
 * - 360° Omnidirectional 3D Camera Orbit (entire space debris shell is 3D accessible)
 * - Full-screen immersive mission control mode
 */
export default function ThreeDebrisGlobe({
  debris = {},
  mission = {},
  simulationScenario = 'LIVE',
  height = '520px',
  onSelectObject,
}) {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const [selectedDebris, setSelectedDebris] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // References
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const earthMeshRef = useRef(null);
  const cloudsMeshRef = useRef(null);
  const debrisPointsRef = useRef(null);
  const satMeshRef = useRef(null);
  const conjunctionMeshRef = useRef(null);
  const riskEllipsoidRef = useRef(null);
  const camArcRef = useRef(null);
  const kesslerGroupRef = useRef(null);

  // 3D Spherical Orbit Camera Navigation (Entire space is accessible)
  const sphericalRef = useRef({
    radius: 4.4,
    theta: 0.0,
    phi: Math.PI * 0.45,
  });
  const momentumRef = useRef({ theta: 0.0016, phi: 0 });
  const isDraggingRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  const altKm = mission?.orbit?.altitude_km || 550;
  const incDeg = mission?.orbit?.inclination_deg || 97.6;

  // Toggle Fullscreen mode
  const toggleFullscreen = () => {
    playClick();
    const elem = containerRef.current;
    if (!elem) return;

    if (!document.fullscreenElement) {
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => setIsFullscreen(!isFullscreen));
      } else {
        setIsFullscreen(!isFullscreen);
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => setIsFullscreen(false));
      } else {
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    // 1. SCENE & CAMERA
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    cameraRef.current = camera;

    // 2. WEBGL RENDERER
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
      const radius = THREE.MathUtils.randFloat(75, 220);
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
    const starMaterial = new THREE.PointsMaterial({
      size: 1.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    scene.add(new THREE.Points(starGeometry, starMaterial));

    // 4. TEXTURE LOADER & PHOTOREALISTIC EARTH
    const textureLoader = new THREE.TextureLoader();
    const dayTex = textureLoader.load(earthDayUrl);
    const nightTex = textureLoader.load(earthLightsUrl);
    const specTex = textureLoader.load(earthSpecularUrl);
    const cloudsTex = textureLoader.load(earthCloudsUrl);
    const radarDotTex = createRadarDotTexture();

    dayTex.colorSpace = THREE.SRGBColorSpace;
    nightTex.colorSpace = THREE.SRGBColorSpace;

    // Earth Sphere: Full NASA Blue Marble fidelity with ocean specular and night lights
    const earthGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const earthMat = new THREE.MeshPhongMaterial({
      map: dayTex,
      specularMap: specTex,
      specular: new THREE.Color(0x336699),
      shininess: 28,
      emissiveMap: nightTex,
      emissive: new THREE.Color(0xffe89a),
      emissiveIntensity: 0.9,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);
    earthMeshRef.current = earthMesh;

    // Concentric 3D Cloud Layer
    const cloudsGeo = new THREE.SphereGeometry(1.014, 64, 64);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    scene.add(cloudsMesh);
    cloudsMeshRef.current = cloudsMesh;

    // Rayleigh Atmospheric Limb Scattering Halo (FrontSide, Clamp-Safe)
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
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 5. 3D KEPLERIAN DEBRIS SWARM (True 3D orbital planes, smooth RAAN dispersion)
    const debCount = 480;
    const debPositions = new Float32Array(debCount * 3);
    const debColors = new Float32Array(debCount * 3);

    const debRadii = new Float32Array(debCount);
    const debIncs = new Float32Array(debCount);
    const debCosNodes = new Float32Array(debCount);
    const debSinNodes = new Float32Array(debCount);
    const debCosIncs = new Float32Array(debCount);
    const debSinIncs = new Float32Array(debCount);
    const debMeanAnomalies = new Float32Array(debCount);
    const debSpeeds = new Float32Array(debCount);

    for (let i = 0; i < debCount; i++) {
      const r = THREE.MathUtils.randFloat(1.08, 1.28);
      const inc = THREE.MathUtils.randFloat(28, 102) * (Math.PI / 180);
      const node = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const meanAnomaly = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const speed = THREE.MathUtils.randFloat(0.003, 0.009) * (Math.random() > 0.5 ? 1 : -1);

      debRadii[i] = r;
      debIncs[i] = inc;
      debCosNodes[i] = Math.cos(node);
      debSinNodes[i] = Math.sin(node);
      debCosIncs[i] = Math.cos(inc);
      debSinIncs[i] = Math.sin(inc);
      debMeanAnomalies[i] = meanAnomaly;
      debSpeeds[i] = speed;

      const isAltRisk = Math.abs(r - (1.0 + altKm / 3800)) < 0.02;
      const randVal = Math.random();

      if (isAltRisk && randVal > 0.6) {
        debColors[i * 3] = 0.98;
        debColors[i * 3 + 1] = 0.25;
        debColors[i * 3 + 2] = 0.35;
      } else if (isAltRisk && randVal > 0.3) {
        debColors[i * 3] = 1.0;
        debColors[i * 3 + 1] = 0.72;
        debColors[i * 3 + 2] = 0.2;
      } else {
        debColors[i * 3] = 0.38;
        debColors[i * 3 + 1] = 0.78;
        debColors[i * 3 + 2] = 0.98;
      }

      const cosU = Math.cos(meanAnomaly);
      const sinU = Math.sin(meanAnomaly);
      debPositions[i * 3] = r * (debCosNodes[i] * cosU - debSinNodes[i] * sinU * debCosIncs[i]);
      debPositions[i * 3 + 1] = r * (debSinNodes[i] * cosU + debCosNodes[i] * sinU * debCosIncs[i]);
      debPositions[i * 3 + 2] = r * (sinU * debSinIncs[i]);
    }

    const debGeo = new THREE.BufferGeometry();
    debGeo.setAttribute('position', new THREE.BufferAttribute(debPositions, 3));
    debGeo.setAttribute('color', new THREE.BufferAttribute(debColors, 3));

    const debMat = new THREE.PointsMaterial({
      size: 4.5,
      sizeAttenuation: false,
      map: radarDotTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const debrisPoints = new THREE.Points(debGeo, debMat);
    scene.add(debrisPoints);

    debrisPointsRef.current = {
      mesh: debrisPoints,
      radii: debRadii,
      cosNodes: debCosNodes,
      sinNodes: debSinNodes,
      cosIncs: debCosIncs,
      sinIncs: debSinIncs,
      meanAnomalies: debMeanAnomalies,
      speeds: debSpeeds,
    };

    // 6. ACTIVE MISSION SATELLITE ORBIT & 3D SPACECRAFT
    const satAltNormalized = 1.0 + (altKm / 3800);
    const incRad = (incDeg * Math.PI) / 180;

    const orbitPoints = [];
    for (let u = 0; u <= 360; u += 3) {
      const uR = (u * Math.PI) / 180;
      const x = satAltNormalized * Math.cos(uR);
      const y = satAltNormalized * Math.sin(uR) * Math.sin(incRad);
      const z = satAltNormalized * Math.sin(uR) * Math.cos(incRad);
      orbitPoints.push(new THREE.Vector3(x, y, z));
    }

    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitMat = new THREE.LineBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.85,
      linewidth: 1.5,
    });
    scene.add(new THREE.Line(orbitGeo, orbitMat));

    // Active Satellite Bus
    const satGroup = new THREE.Group();
    const busGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const busMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.85,
      roughness: 0.15,
    });
    satGroup.add(new THREE.Mesh(busGeo, busMat));

    // Solar Arrays
    const wingGeo = new THREE.BoxGeometry(0.1, 0.022, 0.005);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.5,
      roughness: 0.3,
    });
    const wL = new THREE.Mesh(wingGeo, wingMat);
    wL.position.x = -0.075;
    const wR = new THREE.Mesh(wingGeo, wingMat);
    wR.position.x = 0.075;
    satGroup.add(wL);
    satGroup.add(wR);
    scene.add(satGroup);
    satMeshRef.current = satGroup;

    // 7. CONJUNCTION HAZARD OBJECT (COSMOS 1408 DEB) ORBIT & BEACON
    const debEncounterInc = (82.5 * Math.PI) / 180;
    const debEncounterNode = Math.PI * 0.35;
    const debEncounterPoints = [];
    for (let u = 0; u <= 360; u += 3) {
      const uR = (u * Math.PI) / 180;
      const r = satAltNormalized * 0.995;
      const cosU = Math.cos(uR);
      const sinU = Math.sin(uR);
      const x = r * (Math.cos(debEncounterNode) * cosU - Math.sin(debEncounterNode) * sinU * Math.cos(debEncounterInc));
      const y = r * (Math.sin(debEncounterNode) * cosU + Math.cos(debEncounterNode) * sinU * Math.cos(debEncounterInc));
      const z = r * (sinU * Math.sin(debEncounterInc));
      debEncounterPoints.push(new THREE.Vector3(x, y, z));
    }
    const debOrbitGeo = new THREE.BufferGeometry().setFromPoints(debEncounterPoints);
    const debOrbitMat = new THREE.LineBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.75,
    });
    scene.add(new THREE.Line(debOrbitGeo, debOrbitMat));

    // Conjunction Debris Marker
    const debMarkerGeo = new THREE.SphereGeometry(0.025, 16, 16);
    const debMarkerMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const debMarker = new THREE.Mesh(debMarkerGeo, debMarkerMat);
    scene.add(debMarker);
    conjunctionMeshRef.current = debMarker;

    // Target reticle ring
    const reticleGeo = new THREE.RingGeometry(0.04, 0.05, 32);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const reticleMesh = new THREE.Mesh(reticleGeo, reticleMat);
    debMarker.add(reticleMesh);

    // 8. 3D COLLISION RISK SPHERE
    const riskGeo = new THREE.SphereGeometry(0.09, 20, 20);
    const riskMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const riskEllipsoid = new THREE.Mesh(riskGeo, riskMat);
    riskEllipsoid.visible = false;
    scene.add(riskEllipsoid);
    riskEllipsoidRef.current = riskEllipsoid;

    // 9. COLLISION AVOIDANCE MANEUVER (CAM) BURN ARC
    if (simulationScenario === 'CAM_BURN') {
      const camPoints = [];
      for (let u = 0; u <= 180; u += 4) {
        const uR = (u * Math.PI) / 180;
        const rBoost = satAltNormalized + Math.sin(uR) * 0.085;
        const x = rBoost * Math.cos(uR);
        const y = rBoost * Math.sin(uR) * Math.sin(incRad);
        const z = rBoost * Math.sin(uR) * Math.cos(incRad);
        camPoints.push(new THREE.Vector3(x, y, z));
      }
      const camGeo = new THREE.BufferGeometry().setFromPoints(camPoints);
      const camMat = new THREE.LineBasicMaterial({
        color: 0x10b981,
        linewidth: 2.0,
      });
      const camLine = new THREE.Line(camGeo, camMat);
      scene.add(camLine);
      camArcRef.current = camLine;
    }

    // 10. KESSLER CASCADE FRAGMENTATION CLOUD
    if (simulationScenario === 'KESSLER') {
      const kCount = 280;
      const kPos = new Float32Array(kCount * 3);
      for (let k = 0; k < kCount; k++) {
        const spread = THREE.MathUtils.randFloatSpread(0.2);
        kPos[k * 3] = satAltNormalized + spread;
        kPos[k * 3 + 1] = spread * 0.8;
        kPos[k * 3 + 2] = spread * 0.8;
      }
      const kesslerGeo = new THREE.BufferGeometry();
      kesslerGeo.setAttribute('position', new THREE.BufferAttribute(kPos, 3));
      const kMat = new THREE.PointsMaterial({
        color: 0xf59e0b,
        size: 3.5,
        sizeAttenuation: false,
        map: radarDotTex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      });
      const kMesh = new THREE.Points(kesslerGeo, kMat);
      scene.add(kMesh);
      kesslerGroupRef.current = kMesh;
    }

    // 11. LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirLight.position.set(6, 3, 6);
    scene.add(dirLight);

    earthMesh.rotation.y = -1.2;
    earthMesh.rotation.x = 0.22;
    cloudsMesh.rotation.y = -1.2;

    // 12. RENDER LOOP
    let clock = new THREE.Clock();
    let animFrameId;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // 3D Spherical Camera Orbit (The entire celestial debris area rotates in 3D!)
      if (autoRotateRef.current && !isDraggingRef.current) {
        sphericalRef.current.theta += 0.0016;
      } else if (!isDraggingRef.current) {
        sphericalRef.current.theta += momentumRef.current.theta;
        sphericalRef.current.phi += momentumRef.current.phi;
        sphericalRef.current.phi = Math.max(0.08, Math.min(Math.PI - 0.08, sphericalRef.current.phi));
        momentumRef.current.theta *= 0.92;
        momentumRef.current.phi *= 0.92;
      }

      const r = sphericalRef.current.radius;
      const p = sphericalRef.current.phi;
      const t = sphericalRef.current.theta;

      camera.position.x = r * Math.sin(p) * Math.sin(t);
      camera.position.y = r * Math.cos(p);
      camera.position.z = r * Math.sin(p) * Math.cos(t);
      camera.lookAt(0, 0, 0);

      // Earth & Cloud Rotations
      if (earthMeshRef.current) {
        earthMeshRef.current.rotation.y += 0.0014;
        if (cloudsMeshRef.current) {
          cloudsMeshRef.current.rotation.y = earthMeshRef.current.rotation.y + elapsedTime * 0.0022;
        }
      }

      // Debris Swarm Keplerian Orbital Motion
      if (debrisPointsRef.current) {
        const { mesh, radii, cosNodes, sinNodes, cosIncs, sinIncs, meanAnomalies, speeds } = debrisPointsRef.current;
        const positions = mesh.geometry.attributes.position.array;

        for (let i = 0; i < debCount; i++) {
          meanAnomalies[i] += speeds[i];
          const u = meanAnomalies[i];
          const cosU = Math.cos(u);
          const sinU = Math.sin(u);
          const rDeb = radii[i];

          positions[i * 3] = rDeb * (cosNodes[i] * cosU - sinNodes[i] * sinU * cosIncs[i]);
          positions[i * 3 + 1] = rDeb * (sinNodes[i] * cosU + cosNodes[i] * sinU * cosIncs[i]);
          positions[i * 3 + 2] = rDeb * (sinU * sinIncs[i]);
        }
        mesh.geometry.attributes.position.needsUpdate = true;
      }

      // Active Satellite Orbit Position
      const satAngle = (elapsedTime * 0.35) % (Math.PI * 2);
      const sx = satAltNormalized * Math.cos(satAngle);
      const sy = satAltNormalized * Math.sin(satAngle) * Math.sin(incRad);
      const sz = satAltNormalized * Math.sin(satAngle) * Math.cos(incRad);

      if (satMeshRef.current) {
        satMeshRef.current.position.set(sx, sy, sz);
        const nextX = satAltNormalized * Math.cos(satAngle + 0.05);
        const nextY = satAltNormalized * Math.sin(satAngle + 0.05) * Math.sin(incRad);
        const nextZ = satAltNormalized * Math.sin(satAngle + 0.05) * Math.cos(incRad);
        satMeshRef.current.lookAt(nextX, nextY, nextZ);
      }

      // Conjunction Debris Position
      const debAngle = (elapsedTime * 0.35 + (simulationScenario === 'CONJUNCTION' ? 0.015 : 0.85)) % (Math.PI * 2);
      const rDeb = satAltNormalized * 0.995;
      const cosDebU = Math.cos(debAngle);
      const sinDebU = Math.sin(debAngle);
      const dx = rDeb * (Math.cos(debEncounterNode) * cosDebU - Math.sin(debEncounterNode) * sinDebU * Math.cos(debEncounterInc));
      const dy = rDeb * (Math.sin(debEncounterNode) * cosDebU + Math.cos(debEncounterNode) * sinDebU * Math.cos(debEncounterInc));
      const dz = rDeb * (sinDebU * Math.sin(debEncounterInc));

      if (conjunctionMeshRef.current) {
        conjunctionMeshRef.current.position.set(dx, dy, dz);
        reticleMesh.lookAt(camera.position);
      }

      // Risk Ellipsoid
      if (riskEllipsoidRef.current) {
        const isHazard = simulationScenario === 'CONJUNCTION';
        riskEllipsoidRef.current.visible = isHazard;
        if (isHazard) {
          riskEllipsoidRef.current.position.set(dx, dy, dz);
          const pulse = 1.0 + Math.sin(elapsedTime * 6) * 0.15;
          riskEllipsoidRef.current.scale.set(pulse, pulse, pulse);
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
  }, [simulationScenario, altKm, incDeg]);

  // Pointer Drag Handlers (3D camera orbit around the entire orbital debris system)
  const handlePointerDown = (e) => {
    isDraggingRef.current = true;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    prevPointerRef.current = { x: clientX, y: clientY };
    momentumRef.current = { theta: 0, phi: 0 };
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

    const deltaX = clientX - prevPointerRef.current.x;
    const deltaY = clientY - prevPointerRef.current.y;
    const sensitivity = 0.0055;

    sphericalRef.current.theta -= deltaX * sensitivity;
    sphericalRef.current.phi -= deltaY * sensitivity;
    sphericalRef.current.phi = Math.max(0.08, Math.min(Math.PI - 0.08, sphericalRef.current.phi));

    momentumRef.current = { theta: -deltaX * sensitivity, phi: -deltaY * sensitivity };
    prevPointerRef.current = { x: clientX, y: clientY };
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * 0.0025;
    sphericalRef.current.radius = Math.max(2.4, Math.min(7.8, sphericalRef.current.radius + zoomDelta));
  };

  const handleZoomIn = () => {
    playClick();
    sphericalRef.current.radius = Math.max(2.4, sphericalRef.current.radius - 0.6);
  };

  const handleZoomOut = () => {
    playClick();
    sphericalRef.current.radius = Math.min(7.8, sphericalRef.current.radius + 0.6);
  };

  const handleReset = () => {
    playClick();
    sphericalRef.current = { radius: 4.4, theta: 0.0, phi: Math.PI * 0.45 };
    momentumRef.current = { theta: 0, phi: 0 };
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl bg-[#030612] border border-rose-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-rose-950/20 group transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none w-screen h-screen border-none' : ''
      }`}
      style={{ height: isFullscreen ? '100vh' : height, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* TOP SCIENTIFIC HUD OVERLAY */}
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 border border-rose-500/35 text-[10px] font-mono text-rose-300 backdrop-blur-md shadow-lg">
        <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
        <span className="font-bold tracking-wider uppercase">
          SGP4 DEBRIS RADAR • 480 TRACKED LEO FRAGMENTS
        </span>
      </div>

      {/* ACTIVE SCENARIO BADGE (Top Center) */}
      <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-black/85 border border-white/15 text-[10px] font-mono backdrop-blur-md">
        <span className={`w-2 h-2 rounded-full ${simulationScenario === 'CONJUNCTION' ? 'bg-rose-500 animate-ping' : simulationScenario === 'CAM_BURN' ? 'bg-emerald-400' : 'bg-cyan-400'}`} />
        <span className="text-slate-200 uppercase font-bold">
          {simulationScenario === 'CONJUNCTION'
            ? 'CRITICAL CONJUNCTION <2.5 KM'
            : simulationScenario === 'CAM_BURN'
            ? 'CAM DEFLECTION BURN ACTIVE (+ΔV)'
            : simulationScenario === 'KESSLER'
            ? 'KESSLER CASCADE IN PROGRESS'
            : 'SGP4 CATALOG LIVE'}
        </span>
      </div>

      {/* CLOSEST SCREENED OBJECTS SELECTOR (Bottom Left) */}
      <div className="absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {SAMPLE_DEBRIS_OBJECTS.slice(0, 3).map((obj) => (
          <button
            key={obj.id}
            type="button"
            onClick={() => {
              playClick();
              setSelectedDebris(selectedDebris?.id === obj.id ? null : obj);
              if (onSelectObject) onSelectObject(obj);
            }}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
              selectedDebris?.id === obj.id
                ? 'bg-rose-950/80 border-rose-400 text-rose-200 font-bold'
                : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
          >
            <Crosshair className="w-3 h-3 text-rose-400" />
            <span>{obj.id}</span>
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

      {/* SELECTED DEBRIS TELEMETRY CARD */}
      {selectedDebris && (
        <div className="absolute top-14 left-4 z-20 w-80 p-4 rounded-xl bg-black/95 border border-rose-500/50 font-mono text-xs text-slate-200 backdrop-blur-xl shadow-2xl space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span className="font-bold text-rose-300">{selectedDebris.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDebris(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <span className="text-slate-400">Miss Distance:</span>
            <span className="text-rose-400 text-right font-bold">{selectedDebris.missDist} km</span>
            <span className="text-slate-400">Collision Prob (Pc):</span>
            <span className="text-white text-right font-bold">{selectedDebris.prob}</span>
            <span className="text-slate-400">Altitude / Inc:</span>
            <span className="text-white text-right">{selectedDebris.alt} km / {selectedDebris.inc}°</span>
            <span className="text-slate-400">Radar Cross Section:</span>
            <span className="text-amber-300 text-right">{selectedDebris.rcs}</span>
            <span className="text-slate-400">Relative Velocity:</span>
            <span className="text-white text-right">{selectedDebris.vel} km/s</span>
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT INTERACTIVE TOOLBAR (ZOOM + RESET + FULLSCREEN) */}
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
          title="Reset Orbit Camera"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <div className="w-[1px] h-4 bg-white/20 mx-0.5" />
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Full Screen' : 'Full Screen Simulation'}
          className="p-1.5 rounded-lg text-rose-400 hover:text-rose-200 hover:bg-rose-950/60 transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
