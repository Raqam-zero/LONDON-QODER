'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { isTouchOnlyDevice } from '../lib/device';

const MEDIA_FRAME_SELECTOR = [
  '.work-card-image',
  '.project-media-box',
  '.project-gallery-stage',
  '.services-callus-img',
  '.services-callus-imgbig',
  '.services-works-item-img',
  '.team-item-img',
  '.team-section-img',
  '.team-gallery-stage',
  '.press-item-img',
].join(',');

const PARALLAX_SCALE = 1.12;
const PARALLAX_RATIO = 0.055; // +/- 5.5% vertical travel inside scale(1.12) frame (safe margin against edges)

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Global Scroll-Linked Animation Engine across all pages:
 * 1. Continuous scroll-scrubbed inner image parallax (1:1 linked to viewport progress [-1..+1])
 *    matching ProjectShowcase's inner image glide, synced with CircleBrush hover canvases.
 * 2. Scroll-velocity Bulge/Pinch warp matching live monopo.london's PixiApp BulgePinchFilter
 *    (0.1 exponential decay, [0..0.3] strength clamp, zero distortion at rest).
 * 3. Continuous alternating horizontal scroll scrub on /team's WE ARE display lines.
 */
export default function ScrollEffects() {
  const pathname = usePathname();

  useEffect(() => {
    const reducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touchOnly = isTouchOnlyDevice();
    if (reducedMedia.matches || touchOnly) return;

    let frames: HTMLElement[] = [];
    let weAreLines: HTMLElement[] = [];
    let weAreContainer: HTMLElement | null = null;

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let smoothDelta = 0;
    let signedVel = 0;
    let dirty = true;

    const collect = () => {
      frames = [...document.querySelectorAll<HTMLElement>(MEDIA_FRAME_SELECTOR)];
      for (const frame of frames) {
        frame.setAttribute('data-scroll-parallax', 'active');
        frame.dataset.parallaxScale = String(PARALLAX_SCALE);
      }
      weAreContainer = document.querySelector<HTMLElement>('.team-weare-title');
      weAreLines = weAreContainer
        ? [...weAreContainer.querySelectorAll<HTMLElement>('.team-weare-line')]
        : [];
      dirty = true;
    };

    const update = (now: number) => {
      rafId = 0;
      if (document.hidden || reducedMedia.matches) return;

      const dt = Math.min(64, Math.max(8, now - lastTime));
      lastTime = now;
      const alphaDelta = 1 - Math.exp(-dt / 95);
      const alphaVel = 1 - Math.exp(-dt / 85);

      const vh = window.innerHeight || 1;
      const currentY = window.scrollY;
      const rawDiff = currentY - lastScrollY;
      lastScrollY = currentY;

      // Framerate-independent PixiApp mod-183 bulge velocity smoothing
      const targetDelta = clamp(Math.abs(rawDiff) / 140, 0, 0.3);
      smoothDelta += alphaDelta * (targetDelta - smoothDelta);

      const targetVel = clamp(rawDiff / 90, -1, 1);
      signedVel += alphaVel * (targetVel - signedVel);

      const bulgeActive = smoothDelta > 0.001 || Math.abs(signedVel) > 0.002;
      if (!bulgeActive) {
        smoothDelta = 0;
        signedVel = 0;
      }
      const scaleY = 1 + smoothDelta * 0.16;
      const scaleX = 1 - smoothDelta * 0.04;
      const tiltDeg = signedVel * 2.6;

      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        const rect = frame.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) {
          if (frame.style.transform) frame.style.transform = '';
          continue;
        }

        // Normalized scroll progress: -1 entering bottom, 0 centered, +1 exiting top
        const centerOffset = rect.top + rect.height * 0.5 - vh * 0.5;
        const maxOffset = vh * 0.5 + rect.height * 0.5;
        const progress = clamp(centerOffset / maxOffset, -1, 1);
        const shiftPx = Math.round(progress * rect.height * PARALLAX_RATIO * 100) / 100;

        frame.style.setProperty('--scroll-parallax-y', `${shiftPx}px`);
        frame.style.setProperty('--scroll-parallax-scale', String(PARALLAX_SCALE));
        frame.dataset.parallaxY = String(shiftPx);
        frame.dataset.parallaxScale = String(PARALLAX_SCALE);

        if (bulgeActive) {
          frame.style.transform = `perspective(1200px) rotateX(${Math.round(tiltDeg * 100) / 100}deg) scale3d(${Math.round(scaleX * 10000) / 10000}, ${Math.round(scaleY * 10000) / 10000}, 1)`;
          frame.dataset.scrollBulge = String(Math.round(smoothDelta * 1000) / 1000);
        } else if (frame.style.transform) {
          frame.style.transform = '';
          frame.dataset.scrollBulge = '0';
        }
      }

      // Continuous alternating horizontal scroll scrub on /team's WE ARE display headline
      if (weAreContainer && weAreLines.length && window.innerWidth >= 768) {
        const rect = weAreContainer.getBoundingClientRect();
        if (rect.bottom > -100 && rect.top < vh + 100) {
          const progress = clamp((rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.5 + rect.height * 0.5), -1, 1);
          const maxShift = Math.min(48, window.innerWidth * 0.032);
          for (let i = 0; i < weAreLines.length; i++) {
            const dir = i % 2 === 0 ? -1 : 1;
            const tx = Math.round(progress * maxShift * dir * 100) / 100;
            weAreLines[i].style.transform = `translate3d(${tx}px, 0, 0)`;
          }
        }
      }

      dirty = false;
      if (bulgeActive) {
        rafId = requestAnimationFrame(update);
      }
    };

    const schedule = () => {
      dirty = true;
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(update);
      }
    };

    const onScroll = () => schedule();
    const onResize = () => {
      collect();
      schedule();
    };

    const cleanupStyles = () => {
      for (const frame of frames) {
        frame.removeAttribute('data-scroll-parallax');
        frame.style.removeProperty('--scroll-parallax-y');
        frame.style.removeProperty('--scroll-parallax-scale');
        frame.style.transform = '';
        delete frame.dataset.parallaxY;
        delete frame.dataset.parallaxScale;
        delete frame.dataset.scrollBulge;
      }
      for (const line of weAreLines) {
        line.style.transform = '';
      }
    };

    const onMotionChange = () => {
      if (reducedMedia.matches) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        cleanupStyles();
      } else {
        collect();
        schedule();
      }
    };

    collect();
    schedule();

    // Re-collect when filters or Load More mutate the DOM
    let mutationTimer: ReturnType<typeof setTimeout> | null = null;
    const mutationObserver = new MutationObserver(() => {
      if (mutationTimer) clearTimeout(mutationTimer);
      mutationTimer = setTimeout(() => {
        collect();
        schedule();
      }, 60);
    });
    const main = document.querySelector('main') || document.body;
    mutationObserver.observe(main, { childList: true, subtree: true });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    reducedMedia.addEventListener('change', onMotionChange);

    // Ensure initial scrub runs once fonts/layout settle
    const initTimer = setTimeout(() => {
      if (dirty || !rafId) schedule();
    }, 250);

    return () => {
      clearTimeout(initTimer);
      if (mutationTimer) clearTimeout(mutationTimer);
      if (rafId) cancelAnimationFrame(rafId);
      mutationObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      reducedMedia.removeEventListener('change', onMotionChange);
      cleanupStyles();
    };
  }, [pathname]);

  return null;
}
