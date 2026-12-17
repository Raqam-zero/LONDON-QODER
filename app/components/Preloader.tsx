'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

type PreloaderPhase = 'loading' | 'flying' | 'done';

const INTRO_HOLD_MS = 420;
const FLY_DURATION_MS = 1300;
const FALLBACK_FADE_MS = 1350;

export default function Preloader({ ready }: { ready: boolean }) {
  const logoRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<PreloaderPhase>('loading');
  const [flyTransform, setFlyTransform] = useState<string | null>(null);
  const startedRef = useRef(false);

  // Keep the static header corner logo hidden while the preloader logo is on screen or flying
  useEffect(() => {
    const root = document.documentElement;
    if (phase !== 'done') {
      root.classList.add('is-preloader-active');
    } else {
      root.classList.remove('is-preloader-active');
    }
    return () => {
      root.classList.remove('is-preloader-active');
      root.classList.remove('is-preloader-settled');
    };
  }, [phase]);

  useEffect(() => {
    if (!ready || startedRef.current) return;
    startedRef.current = true;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const logoEl = logoRef.current;

    let holdTimer = 0;
    let finishTimer = 0;
    let raf1 = 0;
    let raf2 = 0;
    let raf3 = 0;
    let handedOff = false;
    let cleanupTransitionListener: (() => void) | null = null;

    const completeHandoff = () => {
      if (handedOff) return;
      handedOff = true;
      if (finishTimer) {
        clearTimeout(finishTimer);
        finishTimer = 0;
      }

      const root = document.documentElement;
      // Disable transition on .fpn-brand-corner BEFORE removing is-preloader-active
      // so it snaps to opacity: 1 in 0ms with zero fade-in flicker
      root.classList.add('is-preloader-settled');
      root.classList.remove('is-preloader-active');

      raf2 = requestAnimationFrame(() => {
        setPhase('done');
        raf3 = requestAnimationFrame(() => {
          root.classList.remove('is-preloader-settled');
        });
      });
    };

    if (reducedMotion) {
      completeHandoff();
      return;
    }

    const startReveal = () => {
      const targetEl = document.querySelector<HTMLElement>('[data-header-brand-logo]');

      if (logoEl && targetEl) {
        const fromRect = logoEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const cornerEl = targetEl.closest<HTMLElement>('.fpn-brand-corner');
        const isTargetVisibleInViewport =
          fromRect.width > 0 &&
          fromRect.height > 0 &&
          targetRect.width > 0 &&
          targetRect.height > 0 &&
          targetRect.top >= 0 &&
          targetRect.bottom <= window.innerHeight &&
          targetRect.left >= 0 &&
          targetRect.right <= window.innerWidth &&
          !cornerEl?.classList.contains('is-hidden-footer');

        if (isTargetVisibleInViewport) {
          const dx = targetRect.left + targetRect.width / 2 - (fromRect.left + fromRect.width / 2);
          const dy = targetRect.top + targetRect.height / 2 - (fromRect.top + fromRect.height / 2);
          const scaleX = targetRect.width / fromRect.width;
          const scaleY = targetRect.height / fromRect.height;

          const onTransitionEnd = (event: TransitionEvent) => {
            if (event.target === logoEl && event.propertyName === 'transform') {
              completeHandoff();
            }
          };
          logoEl.addEventListener('transitionend', onTransitionEnd);
          cleanupTransitionListener = () => logoEl.removeEventListener('transitionend', onTransitionEnd);

          raf1 = requestAnimationFrame(() => {
            setFlyTransform(
              `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scaleX.toFixed(5)}, ${scaleY.toFixed(5)})`,
            );
            setPhase('flying');
          });

          // Safety fallback in case transitionend does not fire (e.g. tab backgrounded)
          finishTimer = window.setTimeout(completeHandoff, FLY_DURATION_MS + 120);
          return;
        }
      }

      // When corner header logo is not visible (e.g. mobile): unhurried, graceful fade out
      raf1 = requestAnimationFrame(() => {
        setPhase('flying');
      });
      finishTimer = window.setTimeout(completeHandoff, FALLBACK_FADE_MS);
    };

    // Let the centered RAQAM ZERO intro logo breathe calmly before gliding/revealing
    holdTimer = window.setTimeout(startReveal, INTRO_HOLD_MS);

    return () => {
      cleanupTransitionListener?.();
      if (holdTimer) clearTimeout(holdTimer);
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (raf3) cancelAnimationFrame(raf3);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, [ready]);

  if (phase === 'done') return null;

  return (
    <div
      className={`preloader${phase === 'flying' ? (flyTransform ? ' is-flying' : ' is-finished') : ''}`}
      aria-hidden="true"
    >
      <div className="preloader-backdrop" />
      <div
        ref={logoRef}
        className="preloader-logo"
        style={flyTransform ? { transform: flyTransform } : undefined}
      >
        <Image
          src="/images/raqam-zero-logo.png"
          alt=""
          width={160}
          height={35}
          className="preloader-logo-img"
          unoptimized
          preload
        />
      </div>
    </div>
  );
}
