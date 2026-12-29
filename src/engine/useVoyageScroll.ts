import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { CHAPTERS } from '../data/content';
import { clamp, type VoyageState } from './voyageTimeline';
import type { ChapterId, VoyageStats } from '../types/portfolio';

export type VoyageTickListener = (state: VoyageState, progress: number, timeSec: number) => void;

export type VoyageRenderMode = 'webgl-3d' | 'canvas-2d' | 'reduced-motion';

export interface VoyageDebugApi {
  getProgress: () => number;
  jumpToProgress: (p: number) => void;
  setInstantProgress: (p: number) => void;
  getStats: () => VoyageStats | null;
  getMode: () => VoyageRenderMode;
  getWebglError: () => string | null;
  triggerContextLost: () => void;
}

declare global {
  interface Window {
    __voyageDebug?: VoyageDebugApi;
  }
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('reducedMotion') === '1') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reducedMotion') === '1') {
      setReduced(true);
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export interface VoyageController {
  activeChapter: ChapterId;
  getProgress: () => number;
  registerScene: (fn: ((p: number, timeSec: number) => VoyageState) | null, getStats: (() => VoyageStats) | null) => void;
  registerOverlay: (fn: VoyageTickListener | null) => void;
  jumpToChapter: (id: ChapterId) => void;
}

/**
 * Single unified requestAnimationFrame scroll coordinator powered by Lenis.
 * ZERO React setState on scroll ticks: only emits discrete chapter changes for nav underline!
 * Keeps Lenis alive across WebGL -> Canvas 2D fallback so scroll progress never resets.
 */
export function useVoyageScroll(
  reducedMotion: boolean,
  renderEngine: 'webgl-3d' | 'canvas-2d',
  webglError: string | null = null,
): VoyageController {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('yard');
  const chapterRef = useRef<ChapterId>('yard');
  const sceneFnRef = useRef<((p: number, timeSec: number) => VoyageState) | null>(null);
  const statsFnRef = useRef<(() => VoyageStats) | null>(null);
  const overlayFnRef = useRef<VoyageTickListener | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const forceEvalRef = useRef(true);
  const engineRef = useRef<'webgl-3d' | 'canvas-2d'>(renderEngine);
  const webglErrorRef = useRef<string | null>(webglError);

  engineRef.current = renderEngine;
  webglErrorRef.current = webglError;

  const readProgress = useCallback(() => {
    const track = document.getElementById('voyage-track');
    const span = track
      ? Math.max(1, track.offsetHeight - window.innerHeight)
      : Math.max(1, document.body.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / span, 0, 1);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      if (import.meta.env.DEV) {
        window.__voyageDebug = {
          getProgress: () => 0,
          jumpToProgress: () => {},
          setInstantProgress: () => {},
          getStats: () => null,
          getMode: () => 'reduced-motion',
          getWebglError: () => webglErrorRef.current,
          triggerContextLost: () => {},
        };
      }
      return () => {
        if (import.meta.env.DEV) {
          delete window.__voyageDebug;
        }
      };
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.3,
    });
    lenisRef.current = lenis;

    let cachedSpan = 1;
    let cachedCasesDocTop = Number.POSITIVE_INFINITY;
    let cachedVh = window.innerHeight;

    const measureLayout = () => {
      cachedVh = window.innerHeight;
      const track = document.getElementById('voyage-track');
      cachedSpan = track
        ? Math.max(1, track.offsetHeight - cachedVh)
        : Math.max(1, document.body.scrollHeight - cachedVh);
      const finale = document.getElementById('cases');
      cachedCasesDocTop = finale
        ? finale.getBoundingClientRect().top + window.scrollY
        : Number.POSITIVE_INFINITY;
    };
    measureLayout();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureLayout())
        : null;
    const trackEl = document.getElementById('voyage-track');
    if (ro && trackEl) ro.observe(trackEl);

    const getProgressAt = (scrollY: number) => clamp(scrollY / cachedSpan, 0, 1);
    const getProgress = () => getProgressAt(window.scrollY);

    let lastProgress = -1;
    let anchorProgress = 0;
    let lastVh = window.innerHeight;
    let rafId = 0;

    const evaluate = (p: number, timeMs: number, scrollY: number) => {
      const timeSec = timeMs * 0.001;
      const state = sceneFnRef.current?.(p, timeSec);
      if (state && overlayFnRef.current) {
        overlayFnRef.current(state, p, timeSec);
      }

      // Discrete chapter detection from cached layout metrics (zero forced sync layout in rAF!)
      let nextChapter: ChapterId = 'yard';
      if (cachedCasesDocTop - scrollY <= cachedVh * 0.45) {
        nextChapter = 'cases';
      } else if (p >= 0.92) {
        nextChapter = 'horizon';
      } else if (p >= 0.71) {
        nextChapter = 'sea';
      } else if (p >= 0.468) {
        nextChapter = 'road';
      } else if (p >= 0.19) {
        nextChapter = 'craft';
      }
      if (nextChapter !== chapterRef.current) {
        chapterRef.current = nextChapter;
        setActiveChapter(nextChapter);
      }
    };

    const loop = (timeMs: number) => {
      // Schedule the next frame first: a throw in evaluate() must not
      // kill the loop and freeze the page on a stale/blank canvas.
      rafId = window.requestAnimationFrame(loop);
      try {
        lenis.raf(timeMs);
        const scrollY = window.scrollY;
        const p = getProgressAt(scrollY);
        // Only update anchorProgress while viewport height is steady (avoids browser pre-resize scrollY clamp!)
        if (cachedVh === lastVh) {
          anchorProgress = p;
        }
        // Always render on forced scene swap or during ocean/cloud/jet phases so waves animate when idle
        if (forceEvalRef.current || Math.abs(p - lastProgress) > 0.00005 || p >= 0.56 || lastProgress < 0) {
          forceEvalRef.current = false;
          lastProgress = p;
          evaluate(p, timeMs, scrollY);
        }
      } catch (err) {
        console.error('Voyage loop error:', err);
      }
    };

    rafId = window.requestAnimationFrame(loop);

    const onResize = () => {
      measureLayout();
      lastVh = cachedVh;
      lenis.resize();
      if (anchorProgress < 0.998) {
        const nextY = anchorProgress * cachedSpan;
        lenis.scrollTo(nextY, { immediate: true, force: true });
        window.scrollTo({ top: nextY, behavior: 'auto' });
        lastProgress = -1;
        evaluate(anchorProgress, performance.now(), nextY);
      } else {
        const sy = window.scrollY;
        lastProgress = -1;
        evaluate(getProgressAt(sy), performance.now(), sy);
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    const scrollToY = (y: number, immediate = false) => {
      lenis.scrollTo(y, { immediate, force: true });
      if (immediate) {
        window.scrollTo({ top: y, behavior: 'auto' });
        const targetP = getProgressAt(y);
        anchorProgress = targetP;
        lastVh = cachedVh;
        lastProgress = -1;
        evaluate(targetP, performance.now(), y);
      }
    };

    if (import.meta.env.DEV) {
      window.__voyageDebug = {
        getProgress,
        jumpToProgress: (p: number) => {
          scrollToY(clamp(p, 0, 1) * cachedSpan, false);
        },
        setInstantProgress: (p: number) => {
          scrollToY(clamp(p, 0, 1) * cachedSpan, true);
        },
        getStats: () => statsFnRef.current?.() ?? null,
        getMode: () => engineRef.current,
        getWebglError: () => webglErrorRef.current,
        triggerContextLost: () => {
          const c = document.querySelector('.voyage-canvas');
          c?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
        },
      };
    }

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      if (import.meta.env.DEV) {
        delete window.__voyageDebug;
      }
    };
  }, [reducedMotion]);

  const registerScene = useCallback(
    (
      fn: ((p: number, timeSec: number) => VoyageState) | null,
      getStats: (() => VoyageStats) | null,
    ) => {
      sceneFnRef.current = fn;
      statsFnRef.current = getStats;
      forceEvalRef.current = true;
    },
    [],
  );

  const registerOverlay = useCallback((fn: VoyageTickListener | null) => {
    overlayFnRef.current = fn;
    forceEvalRef.current = true;
  }, []);

  const jumpToChapter = useCallback(
    (id: ChapterId) => {
      if (reducedMotion) {
        const target = document.getElementById(id === 'cases' ? 'cases' : id);
        target?.scrollIntoView({ behavior: 'auto', block: 'start' });
        return;
      }
      const track = document.getElementById('voyage-track');
      const span = track ? Math.max(1, track.offsetHeight - window.innerHeight) : 1;
      if (id === 'cases') {
        const el = document.getElementById('cases');
        if (el) lenisRef.current?.scrollTo(el, { offset: -64, duration: 1.2 });
        return;
      }
      const meta = CHAPTERS.find((c) => c.id === id);
      if (!meta) return;
      lenisRef.current?.scrollTo(meta.progress * span, { duration: 1.2 });
    },
    [reducedMotion],
  );

  return {
    activeChapter,
    getProgress: readProgress,
    registerScene,
    registerOverlay,
    jumpToChapter,
  };
}
