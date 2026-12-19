'use client';

import { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web';

type PreloaderPhase = 'playing' | 'exiting' | 'done';

const PLAYBACK_SPEED = 1.85;
const HOLD_AFTER_END_MS = 100;
const EXIT_DURATION_MS = 680;
const SAFETY_TIMEOUT_MS = 3400;

// Module-level flag: persists across client-side Next.js route changes,
// so the intro Lottie animation plays ONLY on the initial site load / hard refresh.
let hasPlayedIntro = false;

export default function Preloader({ ready }: { ready: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<PreloaderPhase>(() => (hasPlayedIntro ? 'done' : 'playing'));
  const [animDone, setAnimDone] = useState(() => hasPlayedIntro);
  const exitedRef = useRef(hasPlayedIntro);

  // Skip immediately on subsequent client-side navigations or reduced-motion preference
  useEffect(() => {
    if (hasPlayedIntro) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) return;
    hasPlayedIntro = true;
    const t = setTimeout(() => {
      setAnimDone(true);
      setPhase('done');
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // Keep corner header logo hidden while the intro overlay is opaque
  useEffect(() => {
    const root = document.documentElement;
    if (phase === 'playing') {
      root.classList.add('is-preloader-active');
    } else {
      root.classList.remove('is-preloader-active');
    }
    return () => {
      root.classList.remove('is-preloader-active');
    };
  }, [phase]);

  // Load and play the lightweight self-contained Lottie animation (/media/preloader.json)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || phase !== 'playing' || hasPlayedIntro) return;

    let cancelled = false;
    let animation: AnimationItem | null = null;
    const markDone = () => {
      if (!cancelled) setAnimDone(true);
    };

    const safetyTimer = window.setTimeout(markDone, SAFETY_TIMEOUT_MS);

    void (async () => {
      try {
        const lottieModule = await import('lottie-web');
        if (cancelled || !containerRef.current) return;
        const lottie = lottieModule.default;
        animation = lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop: false,
          autoplay: true,
          path: '/media/preloader.json',
          rendererSettings: {
            preserveAspectRatio: 'xMidYMid meet',
          },
        });
        animation.setSpeed(PLAYBACK_SPEED);
        animation.addEventListener('complete', markDone);
        animation.addEventListener('data_failed', markDone);
      } catch {
        markDone();
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      animation?.destroy();
      animation = null;
    };
  }, [phase]);

  // Smooth fade-out once both the page is ready and the Lottie animation completes
  useEffect(() => {
    if (!ready || !animDone || exitedRef.current || phase === 'done') return;
    exitedRef.current = true;
    hasPlayedIntro = true;

    const holdTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, HOLD_AFTER_END_MS);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, HOLD_AFTER_END_MS + EXIT_DURATION_MS + 60);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(doneTimer);
    };
  }, [ready, animDone, phase]);

  if (phase === 'done') return null;

  return (
    <div
      className={`preloader${phase === 'exiting' ? ' is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div ref={containerRef} className="preloader-lottie-wrap" />
    </div>
  );
}
