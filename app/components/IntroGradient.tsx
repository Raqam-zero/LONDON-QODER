'use client';

import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { isTouchOnlyDevice } from '../lib/device';
import { applyHeaderGlowPalette, createStaticGradient } from '../lib/gradient';
import type { GradientOptions } from '../lib/gradient';

export default function IntroGradient({
  options,
  className,
  ariaLabelledBy,
  ruler = false,
  children,
}: {
  options: GradientOptions;
  className?: string;
  ariaLabelledBy?: string;
  ruler?: boolean;
  children: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const cursorYRef = useRef<HTMLDivElement>(null);
  const cursorXRef = useRef<HTMLDivElement>(null);

  const {
    color1, color2, color3, color4,
    colorSize, colorSpacing, colorRotation, colorSpread,
    displacement, seed: initialSeed, zoom, spacing,
  } = options;
  const offsetX = options.colorOffset[0];
  const offsetY = options.colorOffset[1];
  const posX = options.transformPosition[0];
  const posY = options.transformPosition[1];

  useEffect(() => {
    applyHeaderGlowPalette([color1, color2, color3, color4]);
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    let cancelled = false;
    let frame = 0;
    let inView = true;
    let width = Math.max(1, Math.round(section.offsetWidth));
    let height = Math.max(1, Math.round(section.offsetHeight));
    let rulerHeight = rulerRef.current?.offsetHeight ?? 0;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let hasPointer = false;
    let force = 5;
    let seed = .18;
    let targetForce = force;
    let targetSeed = seed;
    let instance: Awaited<ReturnType<typeof createStaticGradient>> = null;

    const onPointerMove = (event: PointerEvent) => {
      if (touch || reduced.matches) return;
      const w = innerWidth || 1;
      const h = innerHeight || 1;
      pointerX = Math.max(0, Math.min(1, event.clientX / w));
      pointerY = Math.max(0, Math.min(1, event.clientY / h));
      hasPointer = true;
      targetForce = 5 * pointerX;
      targetSeed = 2 * pointerY - 1;
    };

    const resize = () => {
      width = Math.max(1, Math.round(section.offsetWidth));
      height = Math.max(1, Math.round(section.offsetHeight));
      rulerHeight = rulerRef.current?.offsetHeight ?? 0;
      instance?.render(width, height, force, seed);
    };

    const render = () => {
      if (cancelled) return;
      if (!document.hidden && inView && instance) {
        if (!touch && !reduced.matches) {
          force += (targetForce - force) * .1;
          seed += (targetSeed - seed) * .1;
          if (ruler && rulerHeight > 0 && hasPointer) {
            if (cursorYRef.current) cursorYRef.current.style.transform = `translateY(${Math.round(pointerY * rulerHeight * 100) / 100}px) translateZ(0)`;
            if (cursorXRef.current) cursorXRef.current.style.transform = `translateY(${Math.round(pointerX * rulerHeight * 100) / 100}px) translateZ(0)`;
          }
        }
        instance.render(width, height, force, seed);
      }
      frame = requestAnimationFrame(render);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(section);

    const intersectionObserver = new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting);
      if (inView) resize();
    });
    intersectionObserver.observe(section);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', resize);

    const initialize = async () => {
      await new Promise<void>(resolve => queueMicrotask(resolve));
      if (cancelled) return;
      const created = await createStaticGradient(canvas, {
        color1, color2, color3, color4,
        colorSize, colorSpacing, colorRotation, colorSpread,
        colorOffset: [offsetX, offsetY],
        displacement,
        seed: initialSeed,
        transformPosition: [posX, posY],
        zoom,
        spacing,
      });
      if (cancelled) {
        created?.destroy();
        return;
      }
      instance = created;
      resize();
      frame = requestAnimationFrame(render);
    };

    void initialize();

    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
      instance?.destroy();
      instance = null;
    };
  }, [color1, color2, color3, color4, colorSize, colorSpacing, colorRotation, colorSpread, offsetX, offsetY, displacement, initialSeed, posX, posY, zoom, spacing, ruler]);

  return (
    <section ref={sectionRef} className={`intro-gradient${className ? ` ${className}` : ''}`} aria-labelledby={ariaLabelledBy}>
      <canvas ref={canvasRef} className="intro-gradient-canvas" aria-hidden="true" />
      {ruler && (
        <>
          <div ref={rulerRef} className="intro-gradient-ruler" aria-hidden="true">
            {[0, 1].map(cm => (
              <div key={cm} className="intro-gradient-ruler-cm">
                {Array.from({ length: 9 }, (_, mm) => <div key={mm} className="intro-gradient-ruler-mm" />)}
              </div>
            ))}
            <div className="intro-gradient-ruler-cm" />
            <div ref={cursorYRef} className="intro-gradient-ruler-cursor" />
          </div>
          <div className="intro-gradient-ruler intro-gradient-ruler--alt" aria-hidden="true">
            {[0, 1].map(cm => (
              <div key={cm} className="intro-gradient-ruler-cm">
                {Array.from({ length: 9 }, (_, mm) => <div key={mm} className="intro-gradient-ruler-mm" />)}
              </div>
            ))}
            <div className="intro-gradient-ruler-cm" />
            <div ref={cursorXRef} className="intro-gradient-ruler-cursor" />
          </div>
        </>
      )}
      {children}
    </section>
  );
}
