import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useInteractiveGlobe
 * Full-featured hook delivering 3D globe interactivity:
 * - Mouse drag in any direction (yaw & pitch)
 * - Touch drag & multi-touch pinch-to-zoom
 * - Natural momentum & inertia when released
 * - Mouse wheel zoom with damping
 * - Subtle auto-rotation when idle
 * - Clamped limits & smooth reset
 */
export function useInteractiveGlobe({
  initialYaw = -75, // degrees (initially facing South Asia / India & Indian Ocean)
  initialPitch = 15, // degrees (slight downward perspective view)
  initialZoom = 1.0,
  minZoom = 0.65,
  maxZoom = 2.4,
  autoRotateSpeed = 0.12, // deg per frame
  friction = 0.94,
  dragSensitivity = 0.35,
} = {}) {
  const [yaw, setYaw] = useState(initialYaw);
  const [pitch, setPitch] = useState(initialPitch);
  const [zoom, setZoom] = useState(initialZoom);
  const [isDragging, setIsDragging] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);

  // References to keep 60 FPS animation loop free from React state lag
  const stateRef = useRef({
    yaw: initialYaw,
    pitch: initialPitch,
    zoom: initialZoom,
    isDragging: false,
    autoRotate: true,
    vx: 0,
    vy: 0,
    lastX: 0,
    lastY: 0,
    pointers: new Map(),
    initialPinchDist: 0,
    initialPinchZoom: 1.0,
  });

  // Keep stateRef synced with toggleAutoRotate or external changes
  stateRef.current.autoRotate = autoRotate;

  // Animation frame loop for momentum & auto-rotation
  useEffect(() => {
    let animId;

    const tick = () => {
      const s = stateRef.current;

      if (!s.isDragging) {
        let changed = false;

        // Apply momentum
        if (Math.abs(s.vx) > 0.005 || Math.abs(s.vy) > 0.005) {
          s.yaw = (s.yaw + s.vx) % 360;
          s.pitch = Math.max(-85, Math.min(85, s.pitch + s.vy));
          s.vx *= friction;
          s.vy *= friction;
          changed = true;
        } else {
          s.vx = 0;
          s.vy = 0;

          // Subtle auto-rotation when idle
          if (s.autoRotate) {
            s.yaw = (s.yaw + autoRotateSpeed) % 360;
            changed = true;
          }
        }

        if (changed) {
          setYaw(s.yaw);
          setPitch(s.pitch);
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [autoRotateSpeed, friction]);

  // Handle pointer down (mouse or touch)
  const handlePointerDown = useCallback((e) => {
    // Prevent default to prevent text selection or unwanted scrolling on touch
    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // In case element capture is not supported
    }

    const s = stateRef.current;
    s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    s.isDragging = true;
    s.vx = 0;
    s.vy = 0;
    s.lastX = e.clientX;
    s.lastY = e.clientY;

    if (s.pointers.size === 2) {
      const pts = Array.from(s.pointers.values());
      s.initialPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      s.initialPinchZoom = s.zoom;
    }

    setIsDragging(true);
    setHasInteracted(true);
  }, []);

  // Handle pointer move
  const handlePointerMove = useCallback(
    (e) => {
      const s = stateRef.current;
      if (!s.isDragging || !s.pointers.has(e.pointerId)) return;

      e.preventDefault();
      e.stopPropagation();

      s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Multi-touch pinch zoom
      if (s.pointers.size >= 2) {
        const pts = Array.from(s.pointers.values());
        const currentDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (s.initialPinchDist > 5) {
          const ratio = currentDist / s.initialPinchDist;
          const nextZoom = Math.max(minZoom, Math.min(maxZoom, s.initialPinchZoom * ratio));
          s.zoom = nextZoom;
          setZoom(nextZoom);
        }
        return;
      }

      // Single pointer drag
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;

      s.lastX = e.clientX;
      s.lastY = e.clientY;

      const deltaYaw = dx * dragSensitivity;
      const deltaPitch = -dy * dragSensitivity;

      s.yaw = (s.yaw + deltaYaw) % 360;
      s.pitch = Math.max(-85, Math.min(85, s.pitch + deltaPitch));

      // Calculate instantaneous momentum velocity
      s.vx = deltaYaw * 0.45;
      s.vy = deltaPitch * 0.45;

      setYaw(s.yaw);
      setPitch(s.pitch);
    },
    [dragSensitivity, minZoom, maxZoom]
  );

  // Handle pointer up / cancel / leave
  const handlePointerUp = useCallback((e) => {
    const s = stateRef.current;
    if (s.pointers.has(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      s.pointers.delete(e.pointerId);
    }

    if (s.pointers.size === 0) {
      s.isDragging = false;
      setIsDragging(false);
    }
  }, []);

  // Handle mouse wheel zoom
  const handleWheel = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();

      const s = stateRef.current;
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      const nextZoom = Math.max(minZoom, Math.min(maxZoom, s.zoom * factor));

      s.zoom = nextZoom;
      setZoom(nextZoom);
      setHasInteracted(true);
    },
    [minZoom, maxZoom]
  );

  // Reset to initial position
  const resetView = useCallback(() => {
    const s = stateRef.current;
    s.yaw = initialYaw;
    s.pitch = initialPitch;
    s.zoom = initialZoom;
    s.vx = 0;
    s.vy = 0;

    setYaw(initialYaw);
    setPitch(initialPitch);
    setZoom(initialZoom);
  }, [initialYaw, initialPitch, initialZoom]);

  // Step zoom in
  const zoomIn = useCallback(() => {
    const s = stateRef.current;
    const nextZoom = Math.min(maxZoom, s.zoom * 1.2);
    s.zoom = nextZoom;
    setZoom(nextZoom);
    setHasInteracted(true);
  }, [maxZoom]);

  // Step zoom out
  const zoomOut = useCallback(() => {
    const s = stateRef.current;
    const nextZoom = Math.max(minZoom, s.zoom / 1.2);
    s.zoom = nextZoom;
    setZoom(nextZoom);
    setHasInteracted(true);
  }, [minZoom]);

  // Toggle auto-rotation
  const toggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => !prev);
    setHasInteracted(true);
  }, []);

  return {
    yaw,
    pitch,
    zoom,
    yawRad: (yaw * Math.PI) / 180,
    pitchRad: (pitch * Math.PI) / 180,
    isDragging,
    autoRotate,
    hasInteracted,
    toggleAutoRotate,
    resetView,
    zoomIn,
    zoomOut,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
      onWheel: handleWheel,
    },
  };
}
