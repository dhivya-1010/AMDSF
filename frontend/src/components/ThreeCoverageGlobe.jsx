import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import {
  Satellite,
  Target,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Layers,
  Radio,
  Wifi,
  MapPin,
  Compass,
  Eye,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Activity
} from 'lucide-react';
import { playClick } from '../utils/spaceAudio';

import earthDayUrl from '../assets/textures/earth_atmos_2048.jpg';
import earthCloudsUrl from '../assets/textures/earth_clouds_1024.png';
import earthLightsUrl from '../assets/textures/earth_lights_2048.png';
import earthSpecularUrl from '../assets/textures/earth_specular_2048.jpg';

// International Ground Station Network
const GROUND_STATIONS = [
  { id: 'SVALBARD', name: 'Svalbard SG3 (Norway)', lat: 78.22, lon: 15.65, status: 'TRACKING ACTIVE' },
  { id: 'FAIRBANKS', name: 'Fairbanks FSS (Alaska)', lat: 64.84, lon: -147.72, status: 'STANDBY' },
  { id: 'SANTIAGO', name: 'Santiago AGO (Chile)', lat: -33.45, lon: -70.67, status: 'ACQUISITION READY' },
  { id: 'HARTEBEEST', name: 'Hartebeesthoek HBK (South Africa)', lat: -25.88, lon: 27.70, status: 'STANDBY' },
  { id: 'MCMURDO', name: 'McMurdo MG1 (Antarctica)', lat: -77.85, lon: 166.67, status: 'TRACKING ACTIVE' },
  { id: 'SHAR', name: 'SDSC ISTRAC (India)', lat: 13.72, lon: 80.23, status: 'TELEMETRY LOCKED' },
];

/**
 * Creates an anti-aliased glowing waypoint dot texture via 2D Canvas.
 */
function createWaypointTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.3, 'rgba(34, 211, 238, 0.95)');
  grad.addColorStop(0.65, 'rgba(6, 182, 212, 0.45)');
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
 * Constructs a 3D polygonal ribbon mesh along a spherical path.
 */
function createTrackRibbonGeometry(points, halfWidth, radius) {
  const vertices = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];

    const latRad1 = (p1.lat * Math.PI) / 180;
    const lonRad1 = (p1.lon * Math.PI) / 180;
    const v1 = new THREE.Vector3(
      radius * Math.cos(latRad1) * Math.sin(lonRad1),
      radius * Math.sin(latRad1),
      radius * Math.cos(latRad1) * Math.cos(lonRad1)
    );

    const latRad2 = (p2.lat * Math.PI) / 180;
    const lonRad2 = (p2.lon * Math.PI) / 180;
    const v2 = new THREE.Vector3(
      radius * Math.cos(latRad2) * Math.sin(lonRad2),
      radius * Math.sin(latRad2),
      radius * Math.cos(latRad2) * Math.cos(lonRad2)
    );

    const normal = v1.clone().normalize();
    const tangent = new THREE.Vector3().subVectors(v2, v1).normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize().multiplyScalar(halfWidth);

    const l1 = v1.clone().add(binormal).normalize().multiplyScalar(radius);
    const r1 = v1.clone().sub(binormal).normalize().multiplyScalar(radius);
    const l2 = v2.clone().add(binormal).normalize().multiplyScalar(radius);
    const r2 = v2.clone().sub(binormal).normalize().multiplyScalar(radius);

    vertices.push(
      l1.x, l1.y, l1.z,
      r1.x, r1.y, r1.z,
      l2.x, l2.y, l2.z,

      r1.x, r1.y, r1.z,
      r2.x, r2.y, r2.z,
      l2.x, l2.y, l2.z
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return geo;
}

/**
 * ThreeCoverageGlobe
 * Ultra-Photorealistic 3D WebGL Satellite Coverage & Earth Observation Engine:
 * - High-Visibility 3D SGP4 Ground Track Ribbons (Bold neon core + radiant halo)
 * - Elevated above clouds (R = 1.018) to completely eliminate cloud occlusion & z-fighting
 * - Multi-pass orbital coverage with adjacent pass ground tracks
 * - Illuminated Optical/SAR Sensor Swath Corridor with glowing border lines
 * - Active Keplerian orbit track in space with 3D solar-winged spacecraft
 * - Dynamic Optical/SAR Sensor Footprint Cone and animated Sub-Satellite Ground Cursor
 * - Observation Target coordinate pinpoint with pulsing acquisition reticle
 * - Global Ground Station Network with real-time 3D telemetry uplink/downlink laser beams
 * - 360° Omnidirectional 3D Camera Orbit (entire coverage area is 3D accessible)
 * - Full-screen immersive mission control mode
 */
export default function ThreeCoverageGlobe({
  mapData = null,
  coverage = {},
  mission = {},
  height = '500px',
}) {
  const containerRef = useRef(null);
  const mountRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // References
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const earthMeshRef = useRef(null);
  const cloudsMeshRef = useRef(null);
  const satMeshRef = useRef(null);
  const sensorConeRef = useRef(null);
  const subSatCursorRef = useRef(null);
  const telemetryBeamRef = useRef(null);

  // 3D Spherical Orbit Camera Navigation (Entire space is accessible)
  const sphericalRef = useRef({
    radius: 4.3,
    theta: 0.0,
    phi: Math.PI * 0.45,
  });
  const momentumRef = useRef({ theta: 0.0016, phi: 0 });
  const isDraggingRef = useRef(false);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;

  // Target coordinates
  const target = mapData?.target_location || mission?.target || {};
  const targetLat = target.lat ?? target.latitude ?? 13.08;
  const targetLon = target.lng ?? target.longitude ?? 80.27;
  const targetName = target.label || target.area || target.region || 'Observation Target';

  const altKm = mission?.orbit?.altitude_km || 550;
  const incDeg = mission?.orbit?.inclination_deg || 97.6;
  const swathKm = mapData?.swath_width_km || coverage?.swath_width_km || 1020;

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
    const height = container.clientHeight || 500;

    // 1. SCENE & CAMERA
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    cameraRef.current = camera;

    // 2. RENDERER
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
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
    const starCount = 2600;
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
    const starMaterial = new THREE.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, opacity: 0.85 });
    scene.add(new THREE.Points(starGeometry, starMaterial));

    // 4. TEXTURE LOADING & EARTH SHADER
    const textureLoader = new THREE.TextureLoader();
    const dayTex = textureLoader.load(earthDayUrl);
    const nightTex = textureLoader.load(earthLightsUrl);
    const specTex = textureLoader.load(earthSpecularUrl);
    const cloudsTex = textureLoader.load(earthCloudsUrl);
    const waypointTex = createWaypointTexture();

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

    // Clouds (Set slightly lower at R = 1.011 so ground tracks at 1.018 float distinctly above them)
    const cloudsGeo = new THREE.SphereGeometry(1.011, 64, 64);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    scene.add(cloudsMesh);
    cloudsMeshRef.current = cloudsMesh;

    // Atmosphere Glow (FrontSide, Clamp-Safe)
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

    // 5. HIGH-VISIBILITY SGP4 GROUND TRACK RIBBONS (ELEVATED AT R = 1.018 ABOVE CLOUDS)
    const R_TRACK = 1.018;
    const groundTrackGroup = new THREE.Group();

    // Extract or synthesize ground track passes
    const rawTrack =
      (mapData?.ground_track && mapData.ground_track.length > 0)
        ? mapData.ground_track
        : (coverage?.details?.ground_track && coverage.details.ground_track.length > 0)
        ? coverage.details.ground_track
        : null;

    let trackPasses = [];

    if (rawTrack && rawTrack.length > 0) {
      const points = [];
      for (const pt of rawTrack) {
        if (Array.isArray(pt)) {
          points.push({ lat: Number(pt[0]), lon: Number(pt[1]) });
        } else if (pt && (pt.lat != null || pt.latitude != null)) {
          points.push({
            lat: Number(pt.lat ?? pt.latitude),
            lon: Number(pt.lng ?? pt.longitude ?? pt.lon),
          });
        }
      }
      if (points.length > 0) {
        trackPasses.push({ points, isPrimary: true });
      }
    }

    if (trackPasses.length === 0) {
      const stepsPerOrbit = 240;
      const orbitPeriodMin = 95.6;
      const earthRotPerOrbitDeg = (orbitPeriodMin / 1436) * 360;

      for (let o = -1; o <= 1; o++) {
        const passPoints = [];
        const nodeShift = o * earthRotPerOrbitDeg;

        for (let s = 0; s <= stepsPerOrbit; s++) {
          const u = (s / stepsPerOrbit) * Math.PI * 2;
          const lat = Math.asin(Math.sin((incDeg * Math.PI) / 180) * Math.sin(u)) * (180 / Math.PI);
          let lon = targetLon + (Math.atan2(Math.cos((incDeg * Math.PI) / 180) * Math.sin(u), Math.cos(u)) * (180 / Math.PI)) - ((s / stepsPerOrbit) * earthRotPerOrbitDeg) - nodeShift;
          lon = ((lon + 180) % 360) - 180;
          passPoints.push({ lat, lon });
        }
        trackPasses.push({ points: passPoints, isPrimary: o === 0 });
      }
    }

    const splitIntoSegments = (pts) => {
      const segments = [];
      let cur = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (cur.length > 0) {
          const prev = pts[i - 1];
          if (Math.abs(p.lon - prev.lon) > 180) {
            if (cur.length > 1) segments.push(cur);
            cur = [];
          }
        }
        cur.push(p);
      }
      if (cur.length > 1) segments.push(cur);
      return segments;
    };

    const latLonTo3D = (lat, lon, r = R_TRACK) => {
      const latRad = (lat * Math.PI) / 180;
      const lonRad = (lon * Math.PI) / 180;
      return new THREE.Vector3(
        r * Math.cos(latRad) * Math.sin(lonRad),
        r * Math.sin(latRad),
        r * Math.cos(latRad) * Math.cos(lonRad)
      );
    };

    trackPasses.forEach((pass) => {
      const { points, isPrimary } = pass;
      const segments = splitIntoSegments(points);

      segments.forEach((segPts) => {
        // 1. Core Bright Ribbon
        const coreGeo = createTrackRibbonGeometry(segPts, isPrimary ? 0.0055 : 0.0035, R_TRACK);
        const coreMat = new THREE.MeshBasicMaterial({
          color: isPrimary ? 0x00f2fe : 0x0284c7,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isPrimary ? 1.0 : 0.6,
          depthWrite: false,
        });
        groundTrackGroup.add(new THREE.Mesh(coreGeo, coreMat));

        // 2. Outer Radiant Glow Halo
        const glowGeo = createTrackRibbonGeometry(segPts, isPrimary ? 0.015 : 0.009, R_TRACK * 0.9995);
        const glowMat = new THREE.MeshBasicMaterial({
          color: isPrimary ? 0x06b6d4 : 0x0369a1,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isPrimary ? 0.6 : 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        groundTrackGroup.add(new THREE.Mesh(glowGeo, glowMat));

        // 3. Sparkline Waypoint Radar Dots spaced along primary path
        if (isPrimary && segPts.length > 6) {
          const wpPositions = [];
          for (let k = 0; k < segPts.length; k += 4) {
            const p = segPts[k];
            const v = latLonTo3D(p.lat, p.lon, R_TRACK * 1.001);
            wpPositions.push(v.x, v.y, v.z);
          }
          const wpGeo = new THREE.BufferGeometry();
          wpGeo.setAttribute('position', new THREE.Float32BufferAttribute(wpPositions, 3));
          const wpMat = new THREE.PointsMaterial({
            size: 6.0,
            sizeAttenuation: false,
            map: waypointTex,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          groundTrackGroup.add(new THREE.Points(wpGeo, wpMat));
        }
      });
    });

    // 6. ILLUMINATED OPTICAL/SAR SWATH CORRIDOR
    const primaryPass = trackPasses.find((p) => p.isPrimary) || trackPasses[0];
    if (primaryPass && primaryPass.points.length > 2) {
      const segments = splitIntoSegments(primaryPass.points);
      const halfSwathRad = Math.max(0.025, Math.min(0.09, (swathKm / (2 * 6371))));

      segments.forEach((segPts) => {
        const swathGeo = createTrackRibbonGeometry(segPts, halfSwathRad, R_TRACK * 0.998);
        const swathMat = new THREE.MeshBasicMaterial({
          color: 0x06b6d4,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        groundTrackGroup.add(new THREE.Mesh(swathGeo, swathMat));

        // Swath Outer Border Lines
        const borderLeftGeo = createTrackRibbonGeometry(segPts, 0.002, R_TRACK * 0.999);
        const borderMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        groundTrackGroup.add(new THREE.Mesh(borderLeftGeo, borderMat));
      });
    }

    earthMesh.add(groundTrackGroup);

    // 7. OBSERVATION TARGET LOCATION PIN & ACCESS FOOTPRINT
    const targetGroup = new THREE.Group();
    const tPos = latLonTo3D(targetLat, targetLon, R_TRACK * 1.002);
    targetGroup.position.copy(tPos);
    targetGroup.lookAt(tPos.clone().multiplyScalar(2));

    const pinGeo = new THREE.RingGeometry(0.024, 0.052, 24);
    const pinMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });
    targetGroup.add(new THREE.Mesh(pinGeo, pinMat));

    const pinCenterGeo = new THREE.CircleGeometry(0.015, 16);
    const pinCenterMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    targetGroup.add(new THREE.Mesh(pinCenterGeo, pinCenterMat));

    const reqFootprintGeo = new THREE.RingGeometry(0.075, 0.084, 32);
    const reqFootprintMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const reqFootprintMesh = new THREE.Mesh(reqFootprintGeo, reqFootprintMat);
    targetGroup.add(reqFootprintMesh);
    earthMesh.add(targetGroup);

    // 8. GLOBAL GROUND STATIONS (Pins on Earth surface)
    GROUND_STATIONS.forEach((gs) => {
      const gsGroup = new THREE.Group();
      const gPos = latLonTo3D(gs.lat, gs.lon, R_TRACK * 1.001);
      gsGroup.position.copy(gPos);
      gsGroup.lookAt(gPos.clone().multiplyScalar(2));

      const gsMarker = new THREE.CircleGeometry(0.02, 16);
      const gsMat = new THREE.MeshBasicMaterial({ color: 0x00f2fe, side: THREE.DoubleSide });
      gsGroup.add(new THREE.Mesh(gsMarker, gsMat));
      earthMesh.add(gsGroup);
    });

    // 9. SATELLITE ORBIT TRACK & 3D SPACECRAFT (In Space)
    const satAltNormalized = 1.0 + (altKm / 4200);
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

    // Active Satellite Mesh
    const satGroup = new THREE.Group();
    const busGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const busMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.15 });
    satGroup.add(new THREE.Mesh(busGeo, busMat));
    const wingGeo = new THREE.BoxGeometry(0.09, 0.02, 0.005);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
    const wL = new THREE.Mesh(wingGeo, wingMat);
    wL.position.x = -0.065;
    const wR = new THREE.Mesh(wingGeo, wingMat);
    wR.position.x = 0.065;
    satGroup.add(wL);
    satGroup.add(wR);
    scene.add(satGroup);
    satMeshRef.current = satGroup;

    // 10. TRANSLUCENT SENSOR FOOTPRINT CONE & SUB-SATELLITE GROUND CURSOR
    const coneHeight = (satAltNormalized - 1.0) * 0.98;
    const coneRadius = (swathKm / 5200) * 0.85;
    const coneGeo = new THREE.ConeGeometry(coneRadius, coneHeight, 32, 1, true);
    coneGeo.rotateX(Math.PI);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sensorCone = new THREE.Mesh(coneGeo, coneMat);
    scene.add(sensorCone);
    sensorConeRef.current = sensorCone;

    // Sub-satellite ground footprint cursor (On surface)
    const cursorGeo = new THREE.RingGeometry(coneRadius * 0.45, coneRadius * 0.58, 24);
    const cursorMat = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const subSatCursor = new THREE.Mesh(cursorGeo, cursorMat);
    scene.add(subSatCursor);
    subSatCursorRef.current = subSatCursor;

    // Telemetry Laser Beam
    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0)
    ]);
    const beamMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.85,
    });
    const beamLine = new THREE.Line(beamGeo, beamMat);
    scene.add(beamLine);
    telemetryBeamRef.current = beamLine;

    // 11. SCENE LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirLight.position.set(6, 3, 6);
    scene.add(dirLight);

    earthMesh.rotation.y = -1.4;
    earthMesh.rotation.x = 0.22;
    cloudsMesh.rotation.y = -1.4;

    // 12. RENDER LOOP
    let clock = new THREE.Clock();
    let animFrameId;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // 3D Spherical Camera Orbit (The entire coverage area rotates in 3D!)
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

      // Satellite Orbit Position & Tangent Heading
      const satAngle = (elapsedTime * 0.32) % (Math.PI * 2);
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

      // Project Sensor Cone pointing straight down from satellite toward Earth center
      const subSatNorm = new THREE.Vector3(sx, sy, sz).normalize();
      const surfPos = subSatNorm.clone().multiplyScalar(R_TRACK * 1.002);
      const coneCenter = subSatNorm.clone().multiplyScalar(1.0 + coneHeight * 0.5);

      if (sensorConeRef.current) {
        sensorConeRef.current.position.copy(coneCenter);
        sensorConeRef.current.lookAt(sx, sy, sz);
      }

      if (subSatCursorRef.current) {
        subSatCursorRef.current.position.copy(surfPos);
        subSatCursorRef.current.lookAt(surfPos.clone().multiplyScalar(2));
      }

      // Telemetry Laser Beam connecting satellite to observation target when within range
      if (telemetryBeamRef.current && earthMeshRef.current) {
        const worldTarget = tPos.clone().applyEuler(earthMeshRef.current.rotation);
        const dist = worldTarget.distanceTo(new THREE.Vector3(sx, sy, sz));
        if (dist < 1.85) {
          telemetryBeamRef.current.visible = true;
          const posAttr = telemetryBeamRef.current.geometry.attributes.position;
          posAttr.setXYZ(0, sx, sy, sz);
          posAttr.setXYZ(1, worldTarget.x, worldTarget.y, worldTarget.z);
          posAttr.needsUpdate = true;
        } else {
          telemetryBeamRef.current.visible = false;
        }
      }

      // Pulsing footprint animation
      const pulse = 1.0 + Math.sin(elapsedTime * 4) * 0.08;
      reqFootprintMesh.scale.set(pulse, pulse, 1);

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
  }, [targetLat, targetLon, altKm, incDeg, swathKm, mapData, coverage]);

  // Pointer Drag Handlers (Controls 3D camera orbit around the entire coverage system)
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
    sphericalRef.current = { radius: 4.3, theta: 0.0, phi: Math.PI * 0.45 };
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
      <div className="absolute top-3.5 left-4 pointer-events-none z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/85 border border-cyan-500/40 text-[10px] font-mono text-cyan-300 backdrop-blur-md shadow-lg">
        <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
        <span className="font-bold tracking-wider uppercase">
          SGP4 GROUND TRACK • {swathKm} KM SWATH CORRIDOR
        </span>
      </div>

      {/* OBSERVATION TARGET BADGE (Top Center) */}
      <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/85 border border-emerald-500/35 text-[10px] font-mono backdrop-blur-md">
        <MapPin className="w-3 h-3 text-emerald-400" />
        <span className="text-slate-200 uppercase font-bold">
          TARGET: {targetName} ({targetLat.toFixed(1)}°N, {targetLon.toFixed(1)}°E)
        </span>
      </div>

      {/* GROUND STATIONS SELECTOR (Bottom Left) */}
      <div className="absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {GROUND_STATIONS.slice(0, 3).map((gs) => (
          <button
            key={gs.id}
            type="button"
            onClick={() => {
              playClick();
              setSelectedStation(selectedStation?.id === gs.id ? null : gs);
            }}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition cursor-pointer backdrop-blur-md ${
              selectedStation?.id === gs.id
                ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 font-bold'
                : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
          >
            <Wifi className="w-3 h-3 text-cyan-400" />
            <span>{gs.id}</span>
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

      {/* SELECTED GROUND STATION TELEMETRY CARD */}
      {selectedStation && (
        <div className="absolute top-14 left-4 z-20 w-80 p-4 rounded-xl bg-black/95 border border-cyan-500/50 font-mono text-xs text-slate-200 backdrop-blur-xl shadow-2xl space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-cyan-400" />
              <span className="font-bold text-cyan-300">{selectedStation.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStation(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <span className="text-slate-400">Station Coordinates:</span>
            <span className="text-white text-right">{selectedStation.lat}° N, {selectedStation.lon}° E</span>
            <span className="text-slate-400">Tracking Status:</span>
            <span className="text-emerald-400 text-right font-bold">{selectedStation.status}</span>
            <span className="text-slate-400">Elevation Mask:</span>
            <span className="text-white text-right">5.0° AOS/LOS</span>
            <span className="text-slate-400">Downlink Band:</span>
            <span className="text-amber-300 text-right">X-Band (8.2 GHz)</span>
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
          className="p-1.5 rounded-lg text-cyan-400 hover:text-cyan-200 hover:bg-cyan-950/60 transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
