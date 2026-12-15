'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';

interface GlowingLogoProps {
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Replicates the Nubo continuous shader-lit logo effect:
 * A bright white wordmark on a pure black isolated surface, overlaid with a
 * continuously animated light-field canvas composited via `mix-blend-mode: multiply`.
 * Where the luminous wave passes, the strokes shine bright crisp white; elsewhere
 * they softly dim to refined charcoal-silver, creating a living liquid-light sweep.
 */
export default function GlowingLogo({ width = 134, height = 24, className = '' }: GlowingLogoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(width * dpr));
    const ch = Math.max(1, Math.round(height * dpr));
    canvas.width = cw;
    canvas.height = ch;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const drawStatic = () => {
      const grad = ctx.createLinearGradient(0, 0, cw, 0);
      grad.addColorStop(0, '#9ba0ab');
      grad.addColorStop(0.5, '#ffffff');
      grad.addColorStop(1, '#9ba0ab');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    };

    if (reducedMotion.matches) {
      drawStatic();
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      if (!document.hidden) {
        const t = (now - startTime) * 0.001;

        // Refined silver-charcoal ambient base so unlit strokes stay crisp & legible
        ctx.fillStyle = '#7a808f';
        ctx.fillRect(0, 0, cw, ch);

        // Primary sweeping specular light beam (left -> right loop, organic easing)
        const cycle = (t * 0.34) % 1;
        const primaryX = (-0.3 + cycle * 1.6) * cw;
        const primaryY = ch * (0.5 + Math.sin(t * 1.1) * 0.14);
        const primaryRadius = cw * 0.52;

        const primaryGrad = ctx.createRadialGradient(
          primaryX,
          primaryY,
          cw * 0.04,
          primaryX,
          primaryY,
          primaryRadius,
        );
        primaryGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        primaryGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0.98)');
        primaryGrad.addColorStop(0.72, 'rgba(210, 216, 228, 0.55)');
        primaryGrad.addColorStop(1, 'rgba(122, 128, 143, 0)');

        ctx.fillStyle = primaryGrad;
        ctx.fillRect(0, 0, cw, ch);

        // Secondary subtle counter-drifting warm-white sheen for organic shader depth
        const secX = cw * (0.5 + Math.sin(t * 0.65 + 1.4) * 0.45);
        const secY = ch * (0.5 + Math.cos(t * 0.85) * 0.2);
        const secRadius = cw * 0.36;

        const secGrad = ctx.createRadialGradient(secX, secY, 0, secX, secY, secRadius);
        secGrad.addColorStop(0, 'rgba(255, 253, 228, 0.72)');
        secGrad.addColorStop(0.55, 'rgba(232, 238, 248, 0.28)');
        secGrad.addColorStop(1, 'rgba(122, 128, 143, 0)');

        ctx.fillStyle = secGrad;
        ctx.fillRect(0, 0, cw, ch);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    const onMotionChange = () => {
      cancelAnimationFrame(rafId);
      if (reducedMotion.matches) {
        drawStatic();
      } else {
        rafId = requestAnimationFrame(render);
      }
    };
    reducedMotion.addEventListener('change', onMotionChange);

    return () => {
      cancelAnimationFrame(rafId);
      reducedMotion.removeEventListener('change', onMotionChange);
    };
  }, [width, height]);

  return (
    <span
      className={`nubo-glow-logo${className ? ` ${className}` : ''}`}
      style={{ width, height }}
    >
      <Image
        src="/images/monopo-logo.svg"
        width={width}
        height={height}
        alt="monopo london"
        className="nubo-glow-logo-img"
        unoptimized
        preload
      />
      <canvas
        ref={canvasRef}
        className="nubo-glow-logo-shader"
        aria-hidden="true"
      />
    </span>
  );
}
