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
  Activity,
  Maximize2,
  Minimize2,
  Moon,
  Compass
} from 'lucide-react';
import { playClick } from '../utils/spaceAudio';

import earthDayUrl from '../assets/textures/earth_atmos_2048.jpg';
import earthCloudsUrl from '../assets/textures/earth_clouds_1024.png';
import earthLightsUrl from '../assets/textures/earth_lights_2048.png';
import earthSpecularUrl from '../assets/textures/earth_specular_2048.jpg';
import moonMapUrl from '../assets/textures/moon_1024.jpg';

/**
 * ThreeEarthGlobe
 * Ultra-Photorealistic 3D WebGL Earth & Cislunar Space Mission Engine:
 * - NASA Blue Marble Day Map + NASA Black Marble Night City Lights
 * - Dynamic Ocean Specular Sun-Glint + Physical Rayleigh Atmospheric Limb Halo
 * - Concentric 3D Cloud Layer with Coriolis differential rotation
 * - Photorealistic 3D Moon with NASA LRO crater texture and solar phase illumination
 * - 3D Multi-Spectral Deep Space Starfield with stellar classification
 * - Keplerian Satellite Orbit ring & real-time solar-winged spacecraft
 * - 360° Omnidirectional 3D Camera Orbit (the entire celestial area spins and is 3D accessible)
 * - Full-screen immersive mission control mode
 */
export default function ThreeEarthGlobe({
  mission = {},
  orbitAltitude = 550,
  orbitInclination = 97.6,
  showOrbits = true,
  showMagnetosphere = false,
  showAuroralOvals = false,
  height = '520px',
  onSelectObject,
}) {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showClouds, setShowClouds] = useState(true);
  const [showMoon, setShowMoon] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // References
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const earthMeshRef = useRef(null);
  const cloudsMeshRef = useRef(null);
  const moonMeshRef = useRef(null);
  const moonPivotRef = useRef(null);
  const satMeshRef = useRef(null);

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

    // 3. 3D DEEP SPACE MULTI-SPECTRAL STARFIELD (Multi-Spectral Stellar Colors)
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 3000;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = THREE.MathUtils.randFloat(85, 230);
      const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const phi = THREE.MathUtils.randFloat(0, Math.PI);

      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = radius * Math.cos(phi);

      // Stellar classification: O/B (blue-white), A/F (white), G (yellow-white), K/M (orange-red)
      const starType = Math.random();
      if (starType > 0.88) {
        starColors[i * 3] = 0.72;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 1.0;
      } else if (starType > 0.7) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.96;
        starColors[i * 3 + 2] = 0.8;
      } else if (starType > 0.55) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.72;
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
      size: 1.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
    });
    scene.add(new THREE.Points(starGeometry, starMaterial));

    // 4. TEXTURE LOADING & EARTH SHADERS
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
      specular: new THREE.Color(0x336699),
      shininess: 28,
      emissiveMap: nightTex,
      emissive: new THREE.Color(0xffe89a),
      emissiveIntensity: 0.9,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);
    earthMeshRef.current = earthMesh;

    // 5. CONCENTRIC 3D CLOUD LAYER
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

    // 6. RAYLEIGH ATMOSPHERIC LIMB SCATTERING HALO (FrontSide, Clamp-Safe)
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

    // 7. CISLUNAR 3D MOON IN REALISTIC SCALED ORBIT
    const moonPivot = new THREE.Group();
    scene.add(moonPivot);
    moonPivotRef.current = moonPivot;

    const moonGeo = new THREE.SphereGeometry(0.26, 32, 32);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.95,
      metalness: 0.05,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.set(3.1, 0.45, 0);
    moonPivot.add(moonMesh);
    moonMeshRef.current = moonMesh;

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
      opacity: 0.8,
      linewidth: 1.5,
    });
    const orbitLine = new THREE.Line(orbitGeo, orbitMat);
    scene.add(orbitLine);

    // 3D Satellite Bus
    const satGroup = new THREE.Group();
    const busGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const busMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.15 });
    satGroup.add(new THREE.Mesh(busGeo, busMat));
    // Solar Wings
    const wingGeo = new THREE.BoxGeometry(0.1, 0.022, 0.005);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5, roughness: 0.3 });
    const wL = new THREE.Mesh(wingGeo, wingMat);
    wL.position.x = -0.075;
    const wR = new THREE.Mesh(wingGeo, wingMat);
    wR.position.x = 0.075;
    satGroup.add(wL);
    satGroup.add(wR);
    scene.add(satGroup);
    satMeshRef.current = satGroup;

    // 9. OPTIONAL GEOMAGNETIC AURORAL OVALS (Active in Heliophysics views)
    if (showAuroralOvals) {
      const auroraGeo = new THREE.RingGeometry(0.24, 0.38, 32);
      const auroraMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const northAurora = new THREE.Mesh(auroraGeo, auroraMat);
      northAurora.position.set(0, 0.98, 0);
      northAurora.rotation.x = Math.PI * 0.5;
      earthMesh.add(northAurora);

      const southAurora = new THREE.Mesh(auroraGeo, auroraMat.clone());
      southAurora.position.set(0, -0.98, 0);
      southAurora.rotation.x = Math.PI * 0.5;
      earthMesh.add(southAurora);
    }

    // 9.5 OPTIONAL GEOMAGNETIC MAGNETOSPHERE (Active in Heliophysics views)
    if (showMagnetosphere) {
      const magGroup = new THREE.Group();
      const loopMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.35,
      });
      const numLoops = 8;
      for (let l = 0; l < numLoops; l++) {
        const phi = (l / numLoops) * Math.PI * 2;
        const pts = [];
        const L = 1.65;
        for (let theta = -Math.PI * 0.42; theta <= Math.PI * 0.42; theta += 0.08) {
          const r = L * Math.cos(theta) * Math.cos(theta);
          const x = r * Math.cos(theta) * Math.cos(phi);
          const y = r * Math.sin(theta);
          const z = r * Math.cos(theta) * Math.sin(phi);
          pts.push(new THREE.Vector3(x, y, z));
        }
        const loopGeo = new THREE.BufferGeometry().setFromPoints(pts);
        magGroup.add(new THREE.Line(loopGeo, loopMat));
      }

      // Van Allen radiation belt torus
      const beltGeo = new THREE.TorusGeometry(1.45, 0.18, 16, 64);
      const beltMat = new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0.18,
        wireframe: true,
      });
      const beltMesh = new THREE.Mesh(beltGeo, beltMat);
      beltMesh.rotation.x = Math.PI * 0.5;
      magGroup.add(beltMesh);

      earthMesh.add(magGroup);
    }

    // 10. SCENE SUNLIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.3);
    sunLight.position.set(7, 3.5, 7);
    scene.add(sunLight);

    // Initial earth orientation
    earthMesh.rotation.y = -1.2;
    earthMesh.rotation.x = 0.15; // Earth axial tilt
    cloudsMesh.rotation.y = -1.2;

    // 11. 3D RENDER LOOP
    let clock = new THREE.Clock();
    let animFrameId;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // 3D Spherical Camera Orbit (The entire cosmic area rotates in 3D!)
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

      // Moon Orbit Progression around Earth
      if (moonPivotRef.current) {
        moonPivotRef.current.rotation.y = elapsedTime * 0.04 + 0.6;
        if (moonMeshRef.current) {
          moonMeshRef.current.rotation.y += 0.001; // Tidal locking rotation
        }
      }

      // Satellite Orbit Position & Tangent Heading
      if (satMeshRef.current) {
        const satAngle = (elapsedTime * 0.32) % (Math.PI * 2);
        const sx = orbitAltNormalized * Math.cos(satAngle);
        const sy = orbitAltNormalized * Math.sin(satAngle) * Math.sin(incRad);
        const sz = orbitAltNormalized * Math.sin(satAngle) * Math.cos(incRad);
        satMeshRef.current.position.set(sx, sy, sz);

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
  }, [orbitAltitude, orbitInclination, showOrbits, showMagnetosphere, showAuroralOvals]);

  // Pointer Drag Handlers (Controls 3D camera orbit around the entire scene)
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
      className={`relative w-full rounded-2xl bg-[#030612] border border-cyan-500/35 overflow-hidden select-none flex items-center justify-center shadow-2xl shadow-cyan-950/20 group transition-all duration-300 ${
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
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 border border-cyan-500/35 text-[10px] font-mono text-cyan-300 backdrop-blur-md shadow-lg">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
        <span className="font-bold tracking-wider uppercase">
          HELIOCENTRIC & CISLUNAR MISSION ORBIT // {orbitAltitude} KM SSO
        </span>
      </div>

      {/* BOTTOM-LEFT CISLUNAR MOON & AUTO-SPIN CONTROLS */}
      <div className="absolute bottom-3.5 left-4 z-10 flex items-center gap-2 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => {
            playClick();
            setAutoRotate(!autoRotate);
          }}
          className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
            autoRotate
              ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 font-bold'
              : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
          }`}
        >
          {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>SPIN</span>
        </button>

        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 text-slate-300 backdrop-blur-md">
          <Moon className="w-3 h-3 text-slate-400" />
          <span>CISLUNAR MOON (LRO TEXTURED)</span>
        </div>
      </div>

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
          className="p-1.5 rounded-lg text-cyan-400 hover:text-cyan-200 hover:bg-cyan-950/60 transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
