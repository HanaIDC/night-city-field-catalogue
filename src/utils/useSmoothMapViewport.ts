import { useCallback, useEffect, useRef, useState } from 'react';

interface SmoothMapOptions {
  initialScale?: number;
  minScale?: number;
  maxScale?: number;
  disabled?: boolean;
  attachKey?: string;
}

export function useSmoothMapViewport({
  initialScale = 1.05,
  minScale = 0.85,
  maxScale = 5.5,
  disabled = false,
  attachKey = 'map'
}: SmoothMapOptions = {}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const cur = useRef({ x: 0, y: 0, scale: initialScale });
  const target = useRef({ x: 0, y: 0, scale: initialScale });
  const rafRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const dragOriginRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  const [dragging, setDragging] = useState(false);
  const [displayZoom, setDisplayZoom] = useState(Math.round(initialScale * 100));

  const applyTransform = useCallback(() => {
    const st = stageRef.current;
    if (!st) return;
    const { x, y, scale } = cur.current;
    st.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(4)})`;
    st.style.setProperty('--inv-pin-scale', (1 / Math.sqrt(scale)).toFixed(4));
  }, []);

  const startAnim = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      const dx = target.current.x - cur.current.x;
      const dy = target.current.y - cur.current.y;
      const ds = target.current.scale - cur.current.scale;

      // Smooth exponential ease-out per frame
      const k = 0.24;
      if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15 && Math.abs(ds) < 0.0015) {
        cur.current.x = target.current.x;
        cur.current.y = target.current.y;
        cur.current.scale = target.current.scale;
        applyTransform();
        setDisplayZoom(Math.round(cur.current.scale * 100));
        rafRef.current = null;
        return;
      }

      cur.current.x += dx * k;
      cur.current.y += dy * k;
      cur.current.scale += ds * k;
      applyTransform();
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [applyTransform]);

  // Apply initial transform once mounted
  useEffect(() => {
    applyTransform();
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyTransform]);

  // Attach non-passive wheel listener so preventDefault works cleanly with zero browser scroll lag
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      // Cursor offset from viewport center
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);

      // Normalize wheel delta (supports both smooth trackpads and notched mouse wheels)
      const clampedDelta = Math.max(-180, Math.min(180, e.deltaY));
      const factor = Math.exp(-clampedDelta * 0.0022);
      const prevScale = target.current.scale;
      const nextScale = Math.max(minScale, Math.min(maxScale, prevScale * factor));
      const ratio = nextScale / prevScale;

      // Keep the point under the cursor stationary as we zoom
      target.current.x = cx - (cx - target.current.x) * ratio;
      target.current.y = cy - (cy - target.current.y) * ratio;
      target.current.scale = nextScale;
      setDisplayZoom(Math.round(nextScale * 100));
      startAnim();
    };

    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [attachKey, maxScale, minScale, startAnim]);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0 || disabled) return;
      if ((e.target as HTMLElement).closest('.map-pin')) return;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      target.current = { ...cur.current };
      draggingRef.current = true;
      setDragging(true);
      dragOriginRef.current = {
        mx: e.clientX,
        my: e.clientY,
        px: cur.current.x,
        py: cur.current.y
      };
    },
    [disabled]
  );

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!draggingRef.current) return;
      const nx = dragOriginRef.current.px + (e.clientX - dragOriginRef.current.mx);
      const ny = dragOriginRef.current.py + (e.clientY - dragOriginRef.current.my);
      cur.current.x = nx;
      cur.current.y = ny;
      target.current.x = nx;
      target.current.y = ny;
      applyTransform();
    },
    [applyTransform]
  );

  const onMouseUp = useCallback(() => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
  }, []);

  const zoomBy = useCallback(
    (multiplier: number) => {
      const prevScale = target.current.scale;
      const nextScale = Math.max(minScale, Math.min(maxScale, prevScale * multiplier));
      const ratio = nextScale / prevScale;
      target.current.x *= ratio;
      target.current.y *= ratio;
      target.current.scale = nextScale;
      setDisplayZoom(Math.round(nextScale * 100));
      startAnim();
    },
    [maxScale, minScale, startAnim]
  );

  const resetView = useCallback(() => {
    target.current = { x: 0, y: 0, scale: initialScale };
    setDisplayZoom(Math.round(initialScale * 100));
    startAnim();
  }, [initialScale, startAnim]);

  const centerOnPct = useCallback(
    (xPct: number, yPct: number, targetScale = 2.4) => {
      const st = stageRef.current;
      if (!st) return;
      const clampedScale = Math.max(minScale, Math.min(maxScale, targetScale));
      const baseW = st.offsetWidth;
      const baseH = st.offsetHeight;
      target.current = {
        x: (0.5 - xPct / 100) * baseW * clampedScale,
        y: (0.5 - yPct / 100) * baseH * clampedScale,
        scale: clampedScale
      };
      setDisplayZoom(Math.round(clampedScale * 100));
      startAnim();
    },
    [maxScale, minScale, startAnim]
  );

  return {
    viewportRef,
    stageRef,
    dragging,
    displayZoom,
    getCurrentScale: () => cur.current.scale,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    zoomBy,
    resetView,
    centerOnPct,
    reapplyTransform: applyTransform
  };
}
