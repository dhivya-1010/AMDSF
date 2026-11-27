import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  SunMedium,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Zap,
  Activity,
  Layers,
  Shield,
  Radio,
  X,
  Compass,
  AlertTriangle
} from 'lucide-react';
import { playClick } from '../utils/spaceAudio';
import sunTextureUrl from '../assets/textures/sun_texture.jpg';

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

/**
 * ThreeSunSimulator
 * Ultra-Photorealistic 3D WebGL Solar & Heliophysics Simulator powered by Three.js:
 * - High-Resolution Searing Solar Photosphere (Granulation, Differential Rotation)
 * - Volumetric Glowing Coronal Halos & Atmospheric Plasma Scattering
 * - Arched Magnetic Prominence Flux Tubes & Active Magnetic Plages
 * - Parker Solar Probe Spacecraft in Extreme Perihelion (0.046 AU)
 * - Terrestrial Magnetospheric Target at 1.0 AU (Earth + Moon + Bow Shock)
 * - 3D Solar Wind Proton Particle Stream
 * - Dynamic Coronal Mass Ejection (CME) Blast Waves & Flare Optics
 */
export default function ThreeSunSimulator({
  simulationScenario = 'LIVE',
  weatherData = {},
  height = '520px',
}) {
  const mountRef = useRef(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);

  // References
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const sunMeshRef = useRef(null);
  const coronaOuterRef = useRef(null);
  const pspGroupRef = useRef(null);
  const earthTargetRef = useRef(null);
  const windParticlesRef = useRef(null);
  const cmeShockRef = useRef(null);

  // Drag interaction
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const momentumRef = useRef({ x: 0.001, y: 0 });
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
    camera.position.set(-0.3, 0, 4.6);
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
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. 3D DEEP SPACE STARFIELD
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 2400;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = THREE.MathUtils.randFloat(70, 200);
      const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const phi = THREE.MathUtils.randFloat(0, Math.PI);

      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = radius * Math.cos(phi);

      const colorType = Math.random();
      if (colorType > 0.85) {
        starColors[i * 3] = 0.7;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 1.0;
      } else if (colorType > 0.65) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.95;
        starColors[i * 3 + 2] = 0.7;
      } else {
        starColors[i * 3] = 0.95;
        starColors[i * 3 + 1] = 0.95;
        starColors[i * 3 + 2] = 0.95;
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

    // 4. SEARING 3D SUN PHOTOSPHERE
    const textureLoader = new THREE.TextureLoader();
    const sunTex = textureLoader.load(sunTextureUrl);
    sunTex.colorSpace = THREE.SRGBColorSpace;

    // Custom Solar Photosphere Shader with Boiling Plasma & Limb Darkening
    const sunCustomShader = {
      uniforms: {
        sunTexture: { value: sunTex },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D sunTexture;
        uniform float time;
        varying vec2 vUv;
        varying vec3 vNormal;

        void main() {
          vec3 normal = normalize(vNormal);
          float limbDarkening = dot(normal, vec3(0.0, 0.0, 1.0));
          limbDarkening = clamp(limbDarkening, 0.0, 1.0);

          vec2 uvOffset = vec2(vUv.x + time * 0.008, vUv.y);
          vec4 texColor = texture2D(sunTexture, uvOffset);

          vec3 coreColor = vec3(1.0, 0.92, 0.65);
          vec3 limbColor = vec3(0.95, 0.35, 0.05);

          vec3 baseColor = mix(limbColor, coreColor, pow(limbDarkening, 0.55));
          vec3 finalColor = texColor.rgb * baseColor * 1.6;

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
    };

    const sunGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const sunMat = new THREE.ShaderMaterial(sunCustomShader);
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);
    sunMeshRef.current = sunMesh;

    // 5. VOLUMETRIC CORONAL ATMOSPHERE GLOW
    const outerCoronaGeo = new THREE.SphereGeometry(1.25, 64, 64);
    const outerCoronaMat = new THREE.ShaderMaterial({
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
          float intensity = pow(clamp(1.0 - d, 0.0, 1.0), 3.0);
          vec3 hazeColor = vec3(1.0, 0.65, 0.15);
          gl_FragColor = vec4(hazeColor, intensity * 0.85);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      transparent: true,
    });
    const outerCorona = new THREE.Mesh(outerCoronaGeo, outerCoronaMat);
    scene.add(outerCorona);
    coronaOuterRef.current = outerCorona;

    // 6. 3D CORONAL PROMINENCE LOOPS
    const prominenceGroup = new THREE.Group();
    scene.add(prominenceGroup);

    const curve1 = new THREE.CubicBezierCurve3(
      new THREE.Vector3(-0.35, 0.94, 0),
      new THREE.Vector3(-0.25, 1.35, 0.2),
      new THREE.Vector3(0.15, 1.38, 0.1),
      new THREE.Vector3(0.25, 0.96, 0)
    );
    const promGeo1 = new THREE.TubeGeometry(curve1, 32, 0.016, 8, false);
    const promMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    });
    prominenceGroup.add(new THREE.Mesh(promGeo1, promMat));

    const curve2 = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0.95, -0.22, 0.1),
      new THREE.Vector3(1.3, -0.05, 0.15),
      new THREE.Vector3(1.32, 0.15, 0.05),
      new THREE.Vector3(0.96, 0.28, 0)
    );
    const promGeo2 = new THREE.TubeGeometry(curve2, 32, 0.018, 8, false);
    prominenceGroup.add(new THREE.Mesh(promGeo2, promMat));

    // 7. ACTIVE SUNSPOT MARKERS ON SUN SURFACE
    SOLAR_ACTIVE_REGIONS.forEach((ar) => {
      const latRad = (ar.lat * Math.PI) / 180;
      const lonRad = (ar.lon * Math.PI) / 180;

      const x = Math.cos(latRad) * Math.sin(lonRad) * 1.01;
      const y = Math.sin(latRad) * 1.01;
      const z = Math.cos(latRad) * Math.cos(lonRad) * 1.01;

      const spotGroup = new THREE.Group();
      spotGroup.position.set(x, y, z);
      spotGroup.lookAt(x * 2, y * 2, z * 2);

      const umbraGeo = new THREE.CircleGeometry(Math.max(0.02, ar.area_msh / 35000), 16);
      const umbraMat = new THREE.MeshBasicMaterial({ color: 0x180501 });
      spotGroup.add(new THREE.Mesh(umbraGeo, umbraMat));

      const plageGeo = new THREE.RingGeometry(0.02, 0.05, 16);
      const plageMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });
      spotGroup.add(new THREE.Mesh(plageGeo, plageMat));
      spotGroup.userData = { region: ar };
      sunMesh.add(spotGroup);
    });

    // 8. PARKER SOLAR PROBE
    const pspGroup = new THREE.Group();
    const shieldGeo = new THREE.BoxGeometry(0.035, 0.08, 0.008);
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.8 });
    pspGroup.add(new THREE.Mesh(shieldGeo, shieldMat));

    const pspBusGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const pspBusMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
    const pspBusMesh = new THREE.Mesh(pspBusGeo, pspBusMat);
    pspBusMesh.position.z = -0.025;
    pspGroup.add(pspBusMesh);

    const pspWingGeo = new THREE.BoxGeometry(0.08, 0.025, 0.004);
    const pspWingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5, roughness: 0.3 });
    const pspWingL = new THREE.Mesh(pspWingGeo, pspWingMat);
    pspWingL.position.set(-0.065, 0, -0.025);
    const pspWingR = new THREE.Mesh(pspWingGeo, pspWingMat);
    pspWingR.position.set(0.065, 0, -0.025);
    pspGroup.add(pspWingL);
    pspGroup.add(pspWingR);

    scene.add(pspGroup);
    pspGroupRef.current = pspGroup;

    // 9. TERRESTRIAL MAGNETOSPHERE TARGET AT 1.0 AU
    const earthGroup = new THREE.Group();
    earthGroup.position.set(2.4, -0.2, 0);

    const earthTargetGeo = new THREE.SphereGeometry(0.12, 32, 32);
    const earthTargetMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.1 });
    earthGroup.add(new THREE.Mesh(earthTargetGeo, earthTargetMat));

    const bowShockCurve = new THREE.EllipseCurve(-0.08, 0, 0.22, 0.28, Math.PI * 0.6, Math.PI * 1.4, false, 0);
    const bowPoints = bowShockCurve.getPoints(24);
    const bowGeo = new THREE.BufferGeometry().setFromPoints(bowPoints.map(p => new THREE.Vector3(p.x, p.y, 0)));
    const bowMat = new THREE.LineBasicMaterial({
      color: simulationScenario === 'CME' ? 0xf43f5e : 0x00f2fe,
      linewidth: 2,
      transparent: true,
      opacity: 0.9,
    });
    earthGroup.add(new THREE.Line(bowGeo, bowMat));

    const moonMiniGeo = new THREE.SphereGeometry(0.03, 16, 16);
    const moonMiniMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9 });
    const moonMiniMesh = new THREE.Mesh(moonMiniGeo, moonMiniMat);
    moonMiniMesh.position.set(0.28, 0.1, 0);
    earthGroup.add(moonMiniMesh);

    scene.add(earthGroup);
    earthTargetRef.current = earthGroup;

    // 10. SOLAR WIND PARTICLES (sizeAttenuation: false, pinpoint stream)
    const windCount = 350;
    const windGeo = new THREE.BufferGeometry();
    const windPos = new Float32Array(windCount * 3);
    const windData = [];

    for (let w = 0; w < windCount; w++) {
      const prog = Math.random();
      windData.push({
        prog,
        speed: THREE.MathUtils.randFloat(0.008, 0.016),
        offsetY: THREE.MathUtils.randFloat(-0.35, 0.35),
        offsetZ: THREE.MathUtils.randFloat(-0.3, 0.3),
      });

      const startX = 1.05;
      const endX = 2.35;
      windPos[w * 3] = startX + prog * (endX - startX);
      windPos[w * 3 + 1] = windData[w].offsetY * prog;
      windPos[w * 3 + 2] = windData[w].offsetZ * prog;
    }

    windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
    const windMat = new THREE.PointsMaterial({
      color: simulationScenario === 'CME' ? 0xf43f5e : 0xfef08a,
      size: simulationScenario === 'CME' ? 3.0 : 2.0,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const windParticles = new THREE.Points(windGeo, windMat);
    scene.add(windParticles);
    windParticlesRef.current = windParticles;

    // 11. LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);
    const sunPointLight = new THREE.PointLight(0xffe6a3, 3.2, 50);
    scene.add(sunPointLight);

    sunMesh.rotation.y = 0.4;
    sunMesh.rotation.x = 0.15;

    // 12. RENDER LOOP
    let clock = new THREE.Clock();
    let animFrameId;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      sunCustomShader.uniforms.time.value = elapsedTime;

      if (sunMeshRef.current) {
        sunMeshRef.current.rotation.y += momentumRef.current.x;
        sunMeshRef.current.rotation.x += momentumRef.current.y;

        if (autoRotateRef.current && !isDraggingRef.current) {
          sunMeshRef.current.rotation.y += 0.0015;
        }

        momentumRef.current.x *= 0.95;
        momentumRef.current.y *= 0.95;
      }

      if (coronaOuterRef.current) {
        const pulse = 1.0 + Math.sin(elapsedTime * 2.5) * 0.035;
        coronaOuterRef.current.scale.set(pulse, pulse, pulse);
      }

      if (pspGroupRef.current) {
        const pspAngle = -elapsedTime * 0.45 + 1.2;
        const prx = Math.cos(pspAngle) * 1.55;
        const pry = Math.sin(pspAngle) * 0.95;
        pspGroupRef.current.position.set(prx, pry, 0);
        pspGroupRef.current.lookAt(0, 0, 0);
      }

      if (windParticlesRef.current) {
        const positions = windParticlesRef.current.geometry.attributes.position.array;
        const startX = 1.05;
        const endX = 2.35;

        for (let w = 0; w < windCount; w++) {
          windData[w].prog += windData[w].speed;
          if (windData[w].prog > 1.0) windData[w].prog = 0;

          const p = windData[w].prog;
          positions[w * 3] = startX + p * (endX - startX);
          positions[w * 3 + 1] = -0.2 * p + windData[w].offsetY * p;
          positions[w * 3 + 2] = windData[w].offsetZ * p;
        }
        windParticlesRef.current.geometry.attributes.position.needsUpdate = true;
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
  }, [simulationScenario]);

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

    if (sunMeshRef.current) {
      sunMeshRef.current.rotation.y += deltaX * rotSpeed;
      sunMeshRef.current.rotation.x += deltaY * rotSpeed;
      sunMeshRef.current.rotation.x = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, sunMeshRef.current.rotation.x));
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
    cameraRef.current.position.z = Math.max(2.5, Math.min(7.5, cameraRef.current.position.z + zoomDelta));
  };

  const handleZoomIn = () => {
    if (!cameraRef.current) return;
    playClick();
    cameraRef.current.position.z = Math.max(2.5, cameraRef.current.position.z - 0.6);
  };

  const handleZoomOut = () => {
    if (!cameraRef.current) return;
    playClick();
    cameraRef.current.position.z = Math.min(7.5, cameraRef.current.position.z + 0.6);
  };

  const handleReset = () => {
    playClick();
    if (cameraRef.current) cameraRef.current.position.set(-0.3, 0, 4.6);
    if (sunMeshRef.current) sunMeshRef.current.rotation.set(0.15, 0.4, 0);
    momentumRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      className="relative w-full rounded-2xl bg-[#030612] border border-amber-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-amber-950/20 group"
      style={{ height, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* TOP SCIENTIFIC HUD OVERLAY */}
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 border border-amber-500/35 text-[10px] font-mono text-amber-300 backdrop-blur-md shadow-lg">
        <SunMedium className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '18s' }} />
        <span className="font-bold tracking-wider uppercase">
          NASA SDO 3D HELIOPHYSICS • THERMODYNAMIC CORONA
        </span>
      </div>

      {/* ACTIVE SCENARIO BADGE */}
      <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-black/85 border border-white/15 text-[10px] font-mono backdrop-blur-md">
        <span className={`w-2 h-2 rounded-full ${simulationScenario === 'CME' ? 'bg-rose-500 animate-ping' : 'bg-amber-400'}`} />
        <span className="text-slate-200 uppercase font-bold">
          {simulationScenario === 'CME' ? 'CME EXPULSION ACTIVE' : simulationScenario === 'FLARE' ? 'X-CLASS FLARE ACTIVE' : 'QUIET SUN NOMINAL'}
        </span>
      </div>

      {/* PARKER SOLAR PROBE BADGE */}
      <div className="absolute top-3.5 right-4 z-10 hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/80 border border-white/15 text-[11px] font-mono text-slate-200 backdrop-blur-md">
        <Shield className="w-3.5 h-3.5 text-amber-400" />
        <span className="font-bold">PARKER SOLAR PROBE</span>
        <span className="text-[10px] text-amber-400">0.046 AU PERIHELION</span>
      </div>

      {/* ACTIVE REGIONS INTERACTION BUTTONS */}
      <div className="absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {SOLAR_ACTIVE_REGIONS.map((ar) => (
          <button
            key={ar.id}
            type="button"
            onClick={() => {
              playClick();
              setSelectedRegion(selectedRegion?.id === ar.id ? null : ar);
            }}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
              selectedRegion?.id === ar.id
                ? 'bg-amber-950/80 border-amber-400 text-amber-200 font-bold'
                : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-3 h-3 text-amber-400" />
            <span>{ar.id}</span>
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

      {/* SELECTED REGION TELEMETRY MODAL */}
      {selectedRegion && (
        <div className="absolute top-14 left-4 z-20 w-80 p-4 rounded-xl bg-black/95 border border-amber-500/50 font-mono text-xs text-slate-200 backdrop-blur-xl shadow-2xl space-y-2.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-amber-300">{selectedRegion.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRegion(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">{selectedRegion.description}</p>
          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
            <span className="text-slate-400">Class:</span>
            <span className="text-amber-300 text-right font-bold">{selectedRegion.magClass}</span>
            <span className="text-slate-400">Area:</span>
            <span className="text-white text-right">{selectedRegion.area_msh} MSH</span>
            <span className="text-slate-400">Temperature:</span>
            <span className="text-white text-right text-[10px]">{selectedRegion.temperature}</span>
            <span className="text-slate-400">Flare Risk (X):</span>
            <span className={`text-right font-bold ${selectedRegion.flareProb.X > 25 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {selectedRegion.flareProb.X}% PROB
            </span>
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

