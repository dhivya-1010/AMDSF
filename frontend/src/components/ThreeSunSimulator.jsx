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
  Maximize2,
  Minimize2,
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
 * - 360° Omnidirectional 3D Camera Orbit (entire heliophysics space is 3D accessible)
 * - Full-screen immersive mission control mode
 */
export default function ThreeSunSimulator({
  simulationScenario = 'LIVE',
  weatherData = {},
  height = '520px',
}) {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  // 3D Spherical Orbit Camera Navigation (Entire heliophysics space is accessible)
  const sphericalRef = useRef({
    radius: 4.6,
    theta: 0.0,
    phi: Math.PI * 0.48,
  });
  const momentumRef = useRef({ theta: 0.0016, phi: 0 });
  const isDraggingRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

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
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. 3D DEEP SPACE STARFIELD
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 2800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = THREE.MathUtils.randFloat(70, 210);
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

    // 4. SEARING SOLAR PHOTOSPHERE (Convective Granulation Shader)
    const textureLoader = new THREE.TextureLoader();
    const sunTex = textureLoader.load(sunTextureUrl);
    sunTex.colorSpace = THREE.SRGBColorSpace;

    const sunGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const sunMat = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0.0 },
        sunTexture: { value: sunTex },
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
        uniform float time;
        uniform sampler2D sunTexture;
        varying vec2 vUv;
        varying vec3 vNormal;

        void main() {
          vec2 uvWave = vUv;
          uvWave.x += sin(uvWave.y * 14.0 + time * 0.4) * 0.015;
          uvWave.y += cos(uvWave.x * 14.0 + time * 0.3) * 0.015;

          vec4 tex = texture2D(sunTexture, uvWave);

          // Limb darkening effect
          float limb = clamp(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
          vec3 coreColor = vec3(1.0, 0.92, 0.55);
          vec3 edgeColor = vec3(0.95, 0.35, 0.05);
          vec3 sunGlow = mix(edgeColor, coreColor, pow(limb, 0.65));

          gl_FragColor = vec4(tex.rgb * sunGlow * 1.55, 1.0);
        }
      `,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);
    sunMeshRef.current = sunMesh;

    // 5. VOLUMETRIC CORONA HALOS
    // Inner Corona
    const coronaInnerGeo = new THREE.SphereGeometry(1.035, 32, 32);
    const coronaInnerMat = new THREE.ShaderMaterial({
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
          float intensity = pow(clamp(1.0 - d, 0.0, 1.0), 2.2);
          gl_FragColor = vec4(1.0, 0.75, 0.15, intensity * 0.95);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(coronaInnerGeo, coronaInnerMat));

    // Outer Diffuse Corona
    const coronaOuterGeo = new THREE.SphereGeometry(1.22, 32, 32);
    const coronaOuterMat = new THREE.ShaderMaterial({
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
          float intensity = pow(clamp(1.0 - d, 0.0, 1.0), 3.5);
          gl_FragColor = vec4(0.98, 0.45, 0.05, intensity * 0.6);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
    });
    const coronaOuter = new THREE.Mesh(coronaOuterGeo, coronaOuterMat);
    scene.add(coronaOuter);
    coronaOuterRef.current = coronaOuter;

    // 6. MAGNETIC PROMINENCE FLUX LOOPS (Arched magnetic plasma on solar limb)
    const loopGroup = new THREE.Group();
    const loopCurves = [
      { start: new THREE.Vector3(0.85, 0.52, 0), mid: new THREE.Vector3(1.15, 0.85, 0), end: new THREE.Vector3(0.95, 0.35, 0) },
      { start: new THREE.Vector3(-0.9, 0.45, 0), mid: new THREE.Vector3(-1.18, 0.72, 0), end: new THREE.Vector3(-0.8, 0.62, 0) },
      { start: new THREE.Vector3(0.2, -0.98, 0), mid: new THREE.Vector3(0.35, -1.22, 0), end: new THREE.Vector3(0.55, -0.85, 0) },
    ];

    loopCurves.forEach(({ start, mid, end }) => {
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(32);
      const loopGeo = new THREE.BufferGeometry().setFromPoints(points);
      const loopMat = new THREE.LineBasicMaterial({
        color: 0xff6600,
        transparent: true,
        opacity: 0.85,
        linewidth: 2.2,
      });
      loopGroup.add(new THREE.Line(loopGeo, loopMat));
    });
    scene.add(loopGroup);

    // 7. PARKER SOLAR PROBE (Extreme Perihelion at 0.046 AU)
    const pspGroup = new THREE.Group();
    // Heat Shield
    const shieldGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.008, 16);
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.1 });
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.rotation.x = Math.PI * 0.5;
    pspGroup.add(shield);
    // Bus & Solar Wings
    const pspBusGeo = new THREE.BoxGeometry(0.02, 0.02, 0.025);
    const pspBusMat = new THREE.MeshStandardMaterial({ color: 0xffcc00 });
    pspGroup.add(new THREE.Mesh(pspBusGeo, pspBusMat));
    const pspWings = new THREE.BoxGeometry(0.065, 0.005, 0.015);
    const pspWingsMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
    pspGroup.add(new THREE.Mesh(pspWings, pspWingsMat));
    scene.add(pspGroup);
    pspGroupRef.current = pspGroup;

    // 8. 3D SOLAR WIND PARTICLE STREAM (Flowing radially outward from Sun)
    const windCount = 380;
    const windGeo = new THREE.BufferGeometry();
    const windPos = new Float32Array(windCount * 3);
    const windData = [];

    for (let w = 0; w < windCount; w++) {
      const prog = Math.random();
      windData.push({
        prog,
        speed: THREE.MathUtils.randFloat(0.006, 0.018),
        offsetY: THREE.MathUtils.randFloatSpread(0.65),
        offsetZ: THREE.MathUtils.randFloatSpread(0.65),
      });
      windPos[w * 3] = 1.05 + prog * 1.35;
      windPos[w * 3 + 1] = windData[w].offsetY * prog;
      windPos[w * 3 + 2] = windData[w].offsetZ * prog;
    }

    windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
    const windMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 2.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const windPoints = new THREE.Points(windGeo, windMat);
    scene.add(windPoints);
    windParticlesRef.current = windPoints;

    // 9. TERRESTRIAL MAGNETOSPHERE TARGET AT 1.0 AU (Earth + Moon + Bow Shock)
    const earthGroup = new THREE.Group();
    earthGroup.position.set(2.4, -0.2, 0);

    // Target Earth
    const targetEarthGeo = new THREE.SphereGeometry(0.12, 24, 24);
    const targetEarthMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
    earthGroup.add(new THREE.Mesh(targetEarthGeo, targetEarthMat));

    // Target Moon
    const targetMoonGeo = new THREE.SphereGeometry(0.035, 16, 16);
    const targetMoonMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9 });
    const targetMoon = new THREE.Mesh(targetMoonGeo, targetMoonMat);
    targetMoon.position.set(0.24, 0.08, 0);
    earthGroup.add(targetMoon);

    // Sunward Bow Shock Parabola
    const bowCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.25, 0.35, 0),
      new THREE.Vector3(-0.42, 0, 0),
      new THREE.Vector3(-0.25, -0.35, 0)
    );
    const bowGeo = new THREE.BufferGeometry().setFromPoints(bowCurve.getPoints(24));
    const bowMat = new THREE.LineBasicMaterial({ color: 0x00f2fe, linewidth: 2.0 });
    earthGroup.add(new THREE.Line(bowGeo, bowMat));

    scene.add(earthGroup);
    earthTargetRef.current = earthGroup;

    // 10. CME SHOCKWAVE BLAST RING (Active during Coronal Mass Ejection scenario)
    if (simulationScenario === 'CME' || simulationScenario === 'SOLAR_FLARE') {
      const shockGeo = new THREE.RingGeometry(1.2, 1.35, 48);
      const shockMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shockMesh = new THREE.Mesh(shockGeo, shockMat);
      shockMesh.rotation.y = Math.PI * 0.5;
      scene.add(shockMesh);
      cmeShockRef.current = shockMesh;
    }

    // 11. SCENE LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const sunCoreLight = new THREE.PointLight(0xffdd66, 3.5, 50);
    sunCoreLight.position.set(0, 0, 0);
    scene.add(sunCoreLight);

    // 12. RENDER LOOP
    let clock = new THREE.Clock();
    let animFrameId;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // 3D Spherical Camera Orbit (The entire solar system space rotates in 3D!)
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

      camera.position.x = r * Math.sin(p) * Math.sin(t) - 0.2;
      camera.position.y = r * Math.cos(p);
      camera.position.z = r * Math.sin(p) * Math.cos(t);
      camera.lookAt(0, 0, 0);

      // Sun Photosphere Rotation & Shader Turbulence
      if (sunMeshRef.current) {
        sunMeshRef.current.rotation.y += 0.0018;
        sunMat.uniforms.time.value = elapsedTime;
      }

      // Coronal Pulsing
      if (coronaOuterRef.current) {
        const pulse = 1.0 + Math.sin(elapsedTime * 2.5) * 0.035;
        coronaOuterRef.current.scale.set(pulse, pulse, pulse);
      }

      // Parker Solar Probe Orbit
      if (pspGroupRef.current) {
        const pspAngle = -elapsedTime * 0.45 + 1.2;
        const prx = Math.cos(pspAngle) * 1.55;
        const pry = Math.sin(pspAngle) * 0.95;
        pspGroupRef.current.position.set(prx, pry, 0);
        pspGroupRef.current.lookAt(0, 0, 0);
      }

      // Solar Wind Stream Motion
      if (windParticlesRef.current) {
        const positions = windParticlesRef.current.geometry.attributes.position.array;
        const startX = 1.05;
        const endX = 2.35;

        for (let w = 0; w < windCount; w++) {
          windData[w].prog += windData[w].speed;
          if (windData[w].prog > 1.0) windData[w].prog = 0;

          const pProg = windData[w].prog;
          positions[w * 3] = startX + pProg * (endX - startX);
          positions[w * 3 + 1] = -0.2 * pProg + windData[w].offsetY * pProg;
          positions[w * 3 + 2] = windData[w].offsetZ * pProg;
        }
        windParticlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // CME Blast Wave Expansion
      if (cmeShockRef.current) {
        const cmeCycle = (elapsedTime * 0.35) % 1.0;
        const scale = 1.0 + cmeCycle * 2.2;
        cmeShockRef.current.scale.set(scale, scale, scale);
        cmeShockRef.current.position.x = cmeCycle * 1.8;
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

  // Pointer Drag Handlers (Controls 3D camera orbit around the entire solar system)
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
    sphericalRef.current.radius = Math.max(2.5, Math.min(8.0, sphericalRef.current.radius + zoomDelta));
  };

  const handleZoomIn = () => {
    playClick();
    sphericalRef.current.radius = Math.max(2.5, sphericalRef.current.radius - 0.6);
  };

  const handleZoomOut = () => {
    playClick();
    sphericalRef.current.radius = Math.min(8.0, sphericalRef.current.radius + 0.6);
  };

  const handleReset = () => {
    playClick();
    sphericalRef.current = { radius: 4.6, theta: 0.0, phi: Math.PI * 0.48 };
    momentumRef.current = { theta: 0, phi: 0 };
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl bg-[#030612] border border-amber-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-amber-950/20 group transition-all duration-300 ${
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
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 border border-amber-500/35 text-[10px] font-mono text-amber-300 backdrop-blur-md shadow-lg">
        <SunMedium className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '30s' }} />
        <span className="font-bold tracking-wider uppercase">
          HELIOPHYSICS 3D SIMULATOR // 0.046 AU PERIHELION
        </span>
      </div>

      {/* SOLAR ACTIVE REGIONS SELECTOR (Bottom Left) */}
      <div className="absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {SOLAR_ACTIVE_REGIONS.slice(0, 3).map((region) => (
          <button
            key={region.id}
            type="button"
            onClick={() => {
              playClick();
              setSelectedRegion(selectedRegion?.id === region.id ? null : region);
            }}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
              selectedRegion?.id === region.id
                ? 'bg-amber-950/80 border-amber-400 text-amber-200 font-bold'
                : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3 h-3 text-amber-400" />
            <span>{region.id}</span>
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
              ? 'bg-amber-950/80 border-amber-400 text-amber-200 font-bold'
              : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
          }`}
        >
          {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>SPIN</span>
        </button>
      </div>

      {/* SELECTED ACTIVE REGION DOSSIER */}
      {selectedRegion && (
        <div className="absolute top-14 left-4 z-20 w-80 p-4 rounded-xl bg-black/95 border border-amber-500/50 font-mono text-xs text-slate-200 backdrop-blur-xl shadow-2xl space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <SunMedium className="w-4 h-4 text-amber-400" />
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
          className="p-1.5 rounded-lg text-amber-400 hover:text-amber-200 hover:bg-amber-950/60 transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
