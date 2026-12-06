'use client';

import { useEffect, useRef } from 'react';
import type { AnimationItem } from 'lottie-web';

export default function CirclesLottie({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let cancelled = false;
    let animation: AnimationItem | null = null;
    let observer: IntersectionObserver | null = null;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const init = async () => {
      const lottieModule = await import('lottie-web');
      if (cancelled || !el) return;
      const lottie = lottieModule.default;
      animation = lottie.loadAnimation({
        container: el,
        renderer: 'canvas',
        loop: false,
        autoplay: false,
        path: '/services/circles-white.json',
      });

      if (reduced) {
        animation.addEventListener('DOMLoaded', () => {
          animation?.goToAndStop(Math.max(0, (animation?.totalFrames ?? 109) - 1), true);
        });
        return;
      }

      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) animation?.play();
          else animation?.pause();
        });
      });
      observer.observe(el);
    };

    void init();

    return () => {
      cancelled = true;
      observer?.disconnect();
      animation?.destroy();
      animation = null;
    };
  }, []);

  return <div ref={containerRef} className={`services-circles-lottie${className ? ` ${className}` : ''}`} aria-hidden="true" />;
}
