'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';

export interface PressArticle {
  id: string;
  date: string;
  category: {
    uid: string;
    name: string;
  };
  title: string;
  url: string;
  image: {
    src: string;
    width: number;
    height: number;
  };
  imageReveal: {
    src: string;
    width: number;
    height: number;
  };
}

function formatPressDate(isoDate: string) {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function coverSize(srcW: number, srcH: number, dstW: number, dstH: number) {
  const ratio = Math.max(dstW / srcW, dstH / srcH);
  return { width: srcW * ratio, height: srcH * ratio };
}

export default function PressItem({
  article,
  preload = false,
  sizes = '(max-width: 767px) 92vw, 48vw',
}: {
  article: PressArticle;
  preload?: boolean;
  sizes?: string;
}) {
  const maskRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = maskRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (touch || reduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let drawW = 0;
    let drawH = 0;
    let offsetX = 0;
    let offsetY = 0;

    let revealImg: HTMLImageElement | null = null;
    let revealReady = false;
    let active = false;
    let entering = false;
    let mouseX = 0;
    let mouseY = 0;
    let cursorX = 0;
    let cursorY = 0;
    let targetScale = 0;
    let smoothScale = 0;
    let leaveStart = 0;
    let leaveFrom = 0;
    let leaving = false;
    let rafId = 0;

    const resize = () => {
      width = el.offsetWidth;
      height = el.offsetHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fit = coverSize(article.image.width, article.image.height, width, height);
      drawW = fit.width;
      drawH = fit.height;
      offsetX = Math.round(0.5 * (width - drawW));
      offsetY = Math.round(0.5 * (height - drawH));
    };

    const ensureReveal = () => {
      if (revealImg) return;
      const img = new window.Image();
      img.onload = () => {
        revealReady = true;
      };
      img.src = article.imageReveal.src;
      revealImg = img;
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      if (leaving) {
        const t = Math.min(1, (now - leaveStart) / 600);
        const eased = 1 - (1 - t) ** 3;
        smoothScale = leaveFrom * (1 - eased);
        if (t >= 1) {
          smoothScale = 0;
          targetScale = 0;
          leaving = false;
          entering = false;
          active = false;
          rafId = 0;
          return;
        }
      } else if (entering) {
        cursorX += 0.1 * (mouseX - cursorX);
        cursorY += 0.1 * (mouseY - cursorY);
        const dx = Math.abs(mouseX - cursorX);
        const dy = Math.abs(mouseY - cursorY);
        const dv = dx > dy ? dx : dy;
        targetScale = 1 + dv / 100;
        smoothScale += 0.1 * (targetScale - smoothScale);
      }

      if (revealReady && revealImg && smoothScale > 0.002) {
        ctx.save();
        ctx.drawImage(revealImg, offsetX, offsetY, drawW, drawH);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.beginPath();
        ctx.arc(cursorX, cursorY, 60 * smoothScale, 0, Math.PI * 2, false);
        ctx.fill();
        ctx.restore();
      }

      if (active) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!active) {
        active = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      ensureReveal();
      if (!width || !height) resize();
      const rect = el.getBoundingClientRect();
      cursorX = event.clientX - rect.left;
      cursorY = event.clientY - rect.top;
      mouseX = cursorX;
      mouseY = cursorY;
      leaving = false;
      entering = true;
      startLoop();
    };

    const onMove = (event: PointerEvent) => {
      if (!entering || event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      mouseX = event.clientX - rect.left;
      mouseY = event.clientY - rect.top;
    };

    const onLeave = () => {
      if (!entering) return;
      leaving = true;
      leaveStart = performance.now();
      leaveFrom = smoothScale;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    el.addEventListener('pointerenter', onEnter);
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      el.removeEventListener('pointerenter', onEnter);
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [article.image.width, article.image.height, article.imageReveal.src]);

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="press-item"
    >
      <div className="press-item-head press-text-sm">
        <span>{article.category.name}</span>
        <span>{formatPressDate(article.date)}</span>
      </div>
      <div ref={maskRef} className="press-circle-mask press-item-img">
        <Image
          src={article.image.src}
          width={article.image.width}
          height={article.image.height}
          alt={article.title}
          sizes={sizes}
          preload={preload}
          loading={preload ? undefined : 'eager'}
          draggable={false}
          className="press-circle-img"
        />
        <canvas ref={canvasRef} className="press-circle-canvas" aria-hidden="true" />
      </div>
      <div className="press-item-foot">
        <div className="press-h4">{article.title}</div>
        <div className="press-item-foot-btn">
          <span className="press-item-foot-icon" aria-hidden="true" />
          <span className="press-item-foot-label">Read more</span>
        </div>
      </div>
    </a>
  );
}
