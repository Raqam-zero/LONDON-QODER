'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createStaticGradient } from '../lib/gradient';
import type { GradientOptions } from '../lib/gradient';

const TRANSITION_OPTIONS: GradientOptions = {
  color1: '#9A4D33',
  color2: '#FEA900',
  color3: '#FEA900',
  color4: '#9BC99B',
  colorSize: 0,
  colorSpacing: 0.52,
  colorRotation: -0.381592653589793,
  colorSpread: 4.52,
  colorOffset: [-0.7741174697875977, -0.20644775390624992],
  displacement: 4.66,
  seed: -0.06,
  transformPosition: [-0.2816110610961914, -0.43914794921875],
  zoom: 0.72,
  spacing: 4.27,
};

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

/**
 * Full-screen WebGL route transition matching monopo.london's c-AppTransition:
 * - Intercepts internal link clicks and sweeps the warm terracotta/amber/sage WebGL gradient
 *   in over 800ms (colorSize 0 -> 1, randomized displacement 1..5 & seed -0.3..-0.1)
 * - Pauses rendering while Next.js commits the destination route, scrolls to top, then sweeps
 *   out over 800ms (colorSize 1 -> 0) once the destination pathname renders.
 */
export default function RouteTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const routerRef = useRef(router);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const stateRef = useRef({
    phase: 'idle' as 'idle' | 'entering' | 'waiting' | 'leaving',
    startTime: 0,
    fromColorSize: 0,
    toColorSize: 0,
    colorSize: 0,
    fromDisplacement: 4.66,
    toDisplacement: 4.66,
    displacement: 4.66,
    fromSeed: -0.06,
    toSeed: -0.06,
    seed: -0.06,
    navTimer: null as ReturnType<typeof setTimeout> | null,
    safetyTimer: null as ReturnType<typeof setTimeout> | null,
    rafId: 0,
    startLoop: null as (() => void) | null,
    gradient: null as Awaited<ReturnType<typeof createStaticGradient>> | null,
    gradientPromise: null as Promise<Awaited<ReturnType<typeof createStaticGradient>>> | null,
    pathname,
  });

  // Trigger sweep-out when Next.js finishes committing the new pathname
  useEffect(() => {
    const st = stateRef.current;
    const prevPath = st.pathname;
    st.pathname = pathname;

    if (prevPath !== pathname && (st.phase === 'waiting' || st.phase === 'entering')) {
      if (st.safetyTimer) {
        clearTimeout(st.safetyTimer);
        st.safetyTimer = null;
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const cur = stateRef.current;
          if (cur.phase !== 'waiting' && cur.phase !== 'entering') return;
          cur.phase = 'leaving';
          cur.startTime = performance.now();
          cur.fromColorSize = cur.colorSize;
          cur.toColorSize = 0;
          cur.fromDisplacement = cur.displacement;
          cur.toDisplacement = cur.displacement;
          cur.fromSeed = cur.seed;
          cur.toSeed = cur.seed;
          setActive(false);
          window.dispatchEvent(new CustomEvent('monopo:transition', { detail: { active: false } }));
          cur.startLoop?.();
        });
      });
    }
  }, [pathname]);

  useEffect(() => {
    const st = stateRef.current;
    let cancelled = false;

    const ensureGradient = () => {
      if (st.gradient) return Promise.resolve(st.gradient);
      if (!st.gradientPromise && canvasRef.current) {
        st.gradientPromise = createStaticGradient(canvasRef.current, TRANSITION_OPTIONS).then(instance => {
          if (cancelled) {
            instance?.destroy();
            return null;
          }
          st.gradient = instance;
          return instance;
        });
      }
      return st.gradientPromise ?? Promise.resolve(null);
    };

    const drawFrame = () => {
      if (!st.gradient) return;
      // Half-resolution WebGL buffer upscaled smoothly via CSS keeps full-screen sweeps silky at 60fps
      const w = Math.max(1, Math.round(window.innerWidth * 0.5));
      const h = Math.max(1, Math.round(window.innerHeight * 0.5));
      st.gradient.render(w, h, st.displacement, st.seed, st.colorSize);
    };

    const tick = (now: number) => {
      st.rafId = 0;
      if (cancelled || st.phase === 'idle' || st.phase === 'waiting') return;

      const elapsed = now - st.startTime;
      const progress = Math.min(1, Math.max(0, elapsed / 800));
      const eased = easeInOutQuad(progress);

      st.colorSize = st.fromColorSize + (st.toColorSize - st.fromColorSize) * eased;
      st.displacement = st.fromDisplacement + (st.toDisplacement - st.fromDisplacement) * eased;
      st.seed = st.fromSeed + (st.toSeed - st.fromSeed) * eased;
      drawFrame();

      if (progress >= 1) {
        if (st.phase === 'leaving') {
          st.phase = 'idle';
        }
        // Stop RAF once enter reaches peak (colorSize = 1) so the main thread is 100% free for route switch
        return;
      }

      st.rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!st.rafId && !cancelled) {
        st.rafId = requestAnimationFrame(tick);
      }
    };
    st.startLoop = startLoop;

    const beginTransition = (targetHref: string) => {
      if (st.navTimer) clearTimeout(st.navTimer);
      if (st.safetyTimer) clearTimeout(st.safetyTimer);

      st.phase = 'entering';
      st.startTime = performance.now();
      st.fromColorSize = st.colorSize;
      st.toColorSize = 1;
      st.fromDisplacement = st.displacement;
      st.toDisplacement = randomBetween(1, 5);
      st.fromSeed = st.seed;
      st.toSeed = randomBetween(-0.3, -0.1);

      setActive(true);
      window.dispatchEvent(new CustomEvent('monopo:transition', { detail: { active: true } }));
      routerRef.current.prefetch(targetHref);
      void ensureGradient().then(() => {
        if (!cancelled && st.phase !== 'idle') {
          drawFrame();
          startLoop();
        }
      });
      startLoop();

      st.navTimer = setTimeout(() => {
        st.navTimer = null;
        if (st.rafId) {
          cancelAnimationFrame(st.rafId);
          st.rafId = 0;
        }
        st.colorSize = 1;
        st.displacement = st.toDisplacement;
        st.seed = st.toSeed;
        drawFrame();
        st.phase = 'waiting';
        window.scrollTo(0, 0);
        routerRef.current.push(targetHref);

        // Safety fallback in case navigation is aborted or resolves to same route
        st.safetyTimer = setTimeout(() => {
          st.safetyTimer = null;
          if (st.phase === 'waiting') {
            st.phase = 'leaving';
            st.startTime = performance.now();
            st.fromColorSize = st.colorSize;
            st.toColorSize = 0;
            setActive(false);
            window.dispatchEvent(new CustomEvent('monopo:transition', { detail: { active: false } }));
            startLoop();
          }
        }, 2500);
      }, 800);
    };

    const onClickCapture = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href]');
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;
      const anchorTarget = anchor.getAttribute('target');
      if (anchorTarget && anchorTarget !== '_self') return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
      const nextPath = url.pathname.replace(/\/+$/, '') || '/';
      if (currentPath === nextPath && url.search === window.location.search) return;

      event.preventDefault();
      event.stopPropagation();
      beginTransition(url.pathname + url.search + url.hash);
    };

    // Warm shader compilation quietly once idle so the very first route click renders immediately
    const warmTimer = setTimeout(() => {
      if (!cancelled) void ensureGradient();
    }, 1000);

    document.addEventListener('click', onClickCapture, true);

    return () => {
      cancelled = true;
      st.startLoop = null;
      clearTimeout(warmTimer);
      if (st.navTimer) clearTimeout(st.navTimer);
      if (st.safetyTimer) clearTimeout(st.safetyTimer);
      if (st.rafId) cancelAnimationFrame(st.rafId);
      document.removeEventListener('click', onClickCapture, true);
      st.gradient?.destroy();
      st.gradient = null;
      st.gradientPromise = null;
    };
  }, []);

  return (
    <div
      className={`app-transition${active ? ' is-active' : ''}`}
      data-transition-active={active ? 'true' : 'false'}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="app-transition-canvas" />
    </div>
  );
}
