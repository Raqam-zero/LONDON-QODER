'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

type PreloaderPhase = 'loading' | 'flying' | 'done';

const FLY_DURATION_MS = 860;
const FALLBACK_FADE_MS = 650;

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
    };
  }, [phase]);

  useEffect(() => {
    if (!ready || startedRef.current) return;
    startedRef.current = true;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const logoEl = logoRef.current;
    const targetEl = document.querySelector<HTMLElement>('[data-header-brand-logo]');

    let finishTimer = 0;
    let raf1 = 0;
    let raf2 = 0;

    if (!reducedMotion && logoEl && targetEl) {
      const fromRect = logoEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      if (fromRect.width > 0 && targetRect.width > 0 && targetRect.height > 0) {
        const dx = targetRect.left + targetRect.width / 2 - (fromRect.left + fromRect.width / 2);
        const dy = targetRect.top + targetRect.height / 2 - (fromRect.top + fromRect.height / 2);
        const scale = targetRect.width / fromRect.width;

        raf1 = requestAnimationFrame(() => {
          setFlyTransform(`translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`);
          setPhase('flying');
        });

        finishTimer = window.setTimeout(() => {
          // Reveal the real header logo first, then hide the preloader on the next frame for a seamless handoff
          document.documentElement.classList.remove('is-preloader-active');
          raf2 = requestAnimationFrame(() => {
            setPhase('done');
          });
        }, FLY_DURATION_MS);

        return () => {
          if (raf1) cancelAnimationFrame(raf1);
          if (raf2) cancelAnimationFrame(raf2);
          if (finishTimer) clearTimeout(finishTimer);
        };
      }
    }

    // Fallback (mobile where corner logo is hidden, or prefers-reduced-motion): smooth fade out
    raf1 = requestAnimationFrame(() => {
      setPhase('flying');
    });
    finishTimer = window.setTimeout(() => {
      document.documentElement.classList.remove('is-preloader-active');
      setPhase('done');
    }, reducedMotion ? 0 : FALLBACK_FADE_MS);

    return () => {
      if (raf1) cancelAnimationFrame(raf1);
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
