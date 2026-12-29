import { useEffect, useRef, useState } from 'react';
import { Voyage2DScene } from '../engine/Voyage2DScene';
import type { VoyageState } from '../engine/voyageTimeline';
import type { VoyageStats } from '../types/portfolio';
import { assetUrl } from '../utils/assetUrl';

declare global {
  interface Window {
    __voyagePerf?: {
      posterPaintedAt: number | null;
      sceneReadyAt: number | null;
      engine: 'webgl-3d' | 'canvas-2d';
    };
  }
}

interface VoyageCanvasProps {
  reducedMotion: boolean;
  engine: 'webgl-3d' | 'canvas-2d';
  getProgress: () => number;
  registerScene: (
    fn: ((p: number, timeSec: number) => VoyageState) | null,
    getStats: (() => VoyageStats) | null,
  ) => void;
  onFallback2D: (reason: string) => void;
}

export function VoyageCanvas({
  reducedMotion,
  engine,
  getProgress,
  registerScene,
  onFallback2D,
}: VoyageCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const posterImgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let failed = false;
    let scene: { update: (p: number, t: number) => VoyageState; getStats: () => VoyageStats; resize: (w: number, h: number) => void; dispose: () => void } | null = null;
    let raf1 = 0;
    let timerId = 0;

    if (!window.__voyagePerf) {
      window.__voyagePerf = { posterPaintedAt: null, sceneReadyAt: null, engine };
    } else {
      window.__voyagePerf.engine = engine;
    }

    const recordPosterPaint = () => {
      if (window.__voyagePerf && window.__voyagePerf.posterPaintedAt === null) {
        window.__voyagePerf.posterPaintedAt = Math.round(performance.now());
      }
    };

    const img = posterImgRef.current;
    if (img) {
      if (img.complete && img.naturalWidth > 0) recordPosterPaint();
      else img.addEventListener('load', recordPosterPaint, { once: true });
    }

    const markReady = () => {
      if (window.__voyagePerf) {
        window.__voyagePerf.sceneReadyAt = Math.round(performance.now());
        window.__voyagePerf.engine = engine;
      }
      if (wrapRef.current) wrapRef.current.dataset.ready = 'true';
      setSceneReady(true);
    };

    const onResize = () => scene?.resize(window.innerWidth, window.innerHeight);
    window.addEventListener('resize', onResize);

    if (engine === 'canvas-2d') {
      try {
        const s2d = new Voyage2DScene(canvas, window.innerWidth <= 768);
        scene = s2d;
        s2d.update(getProgress(), performance.now() * 0.001);
        registerScene(
          (p, t) => s2d.update(p, t),
          () => s2d.getStats(),
        );
        markReady();
      } catch (err) {
        console.warn('[VoyageCanvas] Canvas 2D failed:', err);
      }

      return () => {
        cancelled = true;
        window.removeEventListener('resize', onResize);
        registerScene(null, null);
        scene?.dispose();
        scene = null;
      };
    }

    // engine === 'webgl-3d'
    const failTo2D = (reason: string) => {
      if (cancelled || failed) return;
      failed = true;
      console.warn('[VoyageCanvas] WebGL unavailable, switching to Canvas 2D:', reason);
      scene?.dispose();
      scene = null;
      registerScene(null, null);
      onFallback2D(reason);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      failTo2D('WebGL context was lost.');
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    // Paint poster & hero typography and yield 40ms BEFORE dynamically importing & initializing Three.js!
    raf1 = window.requestAnimationFrame(() => {
      if (cancelled) return;
      if (img && img.complete && img.naturalWidth > 0) recordPosterPaint();
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        void import('../three/VoyageScene')
          .then(({ VoyageScene }) => {
            if (cancelled) return;
            const s3d = new VoyageScene(canvas, window.innerWidth <= 768);
            scene = s3d;
            s3d.update(getProgress(), performance.now() * 0.001);
            registerScene(
              (p, t) => s3d.update(p, t),
              () => s3d.getStats(),
            );
            markReady();
          })
          .catch((err) => {
            failTo2D(err instanceof Error ? err.message : 'WebGLRenderer failed to initialise.');
          });
      }, 40);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timerId);
      img?.removeEventListener('load', recordPosterPaint);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      registerScene(null, null);
      scene?.dispose();
      scene = null;
    };
  }, [reducedMotion, engine, getProgress, registerScene, onFallback2D]);

  if (reducedMotion) return null;

  return (
    <div
      ref={wrapRef}
      className="voyage-canvas-wrap"
      data-ready={sceneReady ? 'true' : 'false'}
      data-engine={engine}
      aria-hidden="true"
    >
      <div className="voyage-yard-poster">
        <img
          ref={posterImgRef}
          src={assetUrl('/assets/photos/gantry-sunset.jpg')}
          alt=""
          fetchPriority="high"
        />
        <div className="voyage-yard-poster__scrim" />
      </div>
      {/* key={engine} guarantees a fresh unallocated <canvas> when falling back from WebGL -> Canvas 2D */}
      <canvas key={engine} ref={canvasRef} className="voyage-canvas" />
    </div>
  );
}
