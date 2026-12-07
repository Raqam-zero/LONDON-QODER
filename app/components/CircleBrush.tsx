'use client';

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { isTouchOnlyDevice } from '../lib/device';

const revealCache = new Map<string, HTMLImageElement>();

function loadRevealImage(src: string): HTMLImageElement {
  const cached = revealCache.get(src);
  if (cached) return cached;
  const img = new window.Image();
  img.decoding = 'async';
  img.src = src;
  revealCache.set(src, img);
  return img;
}

function coverFit(srcW: number, srcH: number, dstW: number, dstH: number) {
  const ratio = Math.max(dstW / srcW, dstH / srcH);
  const width = srcW * ratio;
  const height = srcH * ratio;
  return {
    width,
    height,
    offsetX: Math.round(0.5 * (dstW - width)),
    offsetY: Math.round(0.5 * (dstH - height)),
  };
}

/**
 * Circular hover-reveal brush canvas matching monopo.london's PixiImage / CircleMask effect:
 * - 60px base radius, velocity-reactive scale (1 + max(|dx|,|dy|) / 100), 0.1 cursor lerp
 * - 600ms quartic ease-out collapse on pointerleave
 * - Cover-fitted reveal image preloaded eagerly via IntersectionObserver + pointerenter
 * - Works on desktop and hybrid Windows touchscreen laptops; ignores finger touch events
 */
export default function CircleBrush({
  containerRef,
  revealSrc,
  className = '',
}: {
  containerRef: RefObject<HTMLElement | null>;
  revealSrc: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = containerRef.current;
    const surface = canvasRef.current;
    if (!box || !surface || !revealSrc) return;
    if (isTouchOnlyDevice()) return;

    const context = surface.getContext('2d');
    if (!context) return;

    const reducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    let revealImg: HTMLImageElement | null = null;
    let frame = 0;
    let running = false;
    let inside = false;
    let clientX = 0;
    let clientY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let scale = 0;
    let leaveTime = 0;
    let leaveScale = 0;

    const ensureReveal = () => {
      if (!revealImg) {
        revealImg = loadRevealImage(revealSrc);
      }
      return revealImg;
    };

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          ensureReveal();
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(box);

    const stop = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      running = false;
      context.clearRect(0, 0, surface.width, surface.height);
      surface.dataset.radius = '0';
    };

    const render = (time: number) => {
      if (document.hidden || reducedMedia.matches) {
        stop();
        return;
      }
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.bottom < -40 || rect.top > window.innerHeight + 40) {
        stop();
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelW = Math.max(1, Math.round(rect.width * dpr));
      const pixelH = Math.max(1, Math.round(rect.height * dpr));
      if (surface.width !== pixelW || surface.height !== pixelH) {
        surface.width = pixelW;
        surface.height = pixelH;
      }

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, rect.width, rect.height);

      const mouseX = clientX - rect.left;
      const mouseY = clientY - rect.top;
      smoothX += (mouseX - smoothX) * 0.1;
      smoothY += (mouseY - smoothY) * 0.1;

      if (inside) {
        const dv = Math.max(Math.abs(mouseX - smoothX), Math.abs(mouseY - smoothY));
        const target = 1 + dv / 100;
        scale += (target - scale) * 0.1;
      } else {
        const progress = Math.min(1, (time - leaveTime) / 600);
        scale = leaveScale * Math.pow(1 - progress, 4);
      }

      const img = ensureReveal();
      if (scale > 0.002 && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const fit = coverFit(img.naturalWidth, img.naturalHeight, rect.width, rect.height);
        const pScale = parseFloat(box.dataset.parallaxScale || '1') || 1;
        const pY = parseFloat(box.dataset.parallaxY || '0') || 0;
        const drawW = fit.width * pScale;
        const drawH = fit.height * pScale;
        const drawX = 0.5 * (rect.width - drawW);
        const drawY = 0.5 * (rect.height - drawH) + pY;
        context.save();
        context.drawImage(img, drawX, drawY, drawW, drawH);
        context.globalCompositeOperation = 'destination-in';
        context.beginPath();
        context.arc(smoothX, smoothY, 60 * scale, 0, Math.PI * 2, false);
        context.fill();
        context.restore();
      }

      surface.dataset.radius = String(Math.round(60 * scale * 100) / 100);

      if (!inside && time - leaveTime >= 600) {
        stop();
        return;
      }
      frame = requestAnimationFrame(render);
    };

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || reducedMedia.matches) return;
      ensureReveal();
      const rect = box.getBoundingClientRect();
      clientX = event.clientX;
      clientY = event.clientY;
      smoothX = clientX - rect.left;
      smoothY = clientY - rect.top;
      inside = true;
      if (!running) {
        running = true;
        frame = requestAnimationFrame(render);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (!inside || event.pointerType === 'touch') return;
      clientX = event.clientX;
      clientY = event.clientY;
    };

    const onLeave = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !inside) return;
      inside = false;
      leaveTime = performance.now();
      leaveScale = scale;
    };

    box.addEventListener('pointerenter', onEnter);
    window.addEventListener('pointermove', onMove, { passive: true });
    box.addEventListener('pointerleave', onLeave);
    reducedMedia.addEventListener('change', stop);

    return () => {
      observer.disconnect();
      stop();
      box.removeEventListener('pointerenter', onEnter);
      window.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerleave', onLeave);
      reducedMedia.removeEventListener('change', stop);
    };
  }, [containerRef, revealSrc]);

  return (
    <canvas
      ref={canvasRef}
      className={className ? `circle-brush-canvas ${className}` : 'circle-brush-canvas'}
      data-radius="0"
      aria-hidden="true"
    />
  );
}
