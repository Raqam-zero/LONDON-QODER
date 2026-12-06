'use client';

import Image from 'next/image';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { MediaImage, RichTextBlock } from '../lib/caseStudies';

export function RichText({ blocks, className }: { blocks: RichTextBlock[]; className?: string }) {
  const nodes: ReactNode[] = [];
  let i = 0;
  while (i < blocks.length) {
    const block = blocks[i];
    if (block.type === 'list-item' || block.type === 'o-list-item') {
      const ordered = block.type === 'o-list-item';
      const items: RichTextBlock[] = [];
      while (i < blocks.length && blocks[i].type === block.type) {
        items.push(blocks[i]);
        i += 1;
      }
      const ListTag = ordered ? 'ol' : 'ul';
      nodes.push(<ListTag key={`list-${i}`}>{items.map((item, idx) => <li key={idx}>{renderSpans(item)}</li>)}</ListTag>);
      continue;
    }
    if (block.text.trim() || block.spans.length > 0) {
      nodes.push(<p key={i}>{renderSpans(block)}</p>);
    }
    i += 1;
  }
  return <div className={`project-richtext${className ? ` ${className}` : ''}`}>{nodes}</div>;
}

function renderSpans(block: RichTextBlock): ReactNode {
  const { text, spans } = block;
  if (!spans.length) return text;
  const boundaries = new Set<number>([0, text.length]);
  for (const s of spans) {
    boundaries.add(Math.max(0, Math.min(text.length, s.start)));
    boundaries.add(Math.max(0, Math.min(text.length, s.end)));
  }
  const points = [...boundaries].sort((a, b) => a - b);
  return points.slice(0, -1).map((start, idx) => {
    const end = points[idx + 1];
    if (end <= start) return null;
    let content: ReactNode = text.slice(start, end);
    const active = spans.filter(s => s.start <= start && s.end >= end);
    for (const span of active) {
      if (span.type === 'strong') content = <strong>{content}</strong>;
      else if (span.type === 'em') content = <em>{content}</em>;
      else if (span.type === 'hyperlink' && span.url) {
        const external = /^https?:\/\//i.test(span.url);
        content = <a href={span.url} target={span.target || (external ? '_blank' : undefined)} rel={external ? 'noopener noreferrer' : undefined}>{content}</a>;
      }
    }
    return <Fragment key={start}>{content}</Fragment>;
  });
}

export function RevealImage({ image, reveal, ratio, sizes, className, preload = false }: { image: MediaImage; reveal?: MediaImage | null; ratio?: number; sizes: string; className?: string; preload?: boolean }) {
  const [loaded, setLoaded] = useState(preload);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const revealRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!reveal || !canvasRef.current || !boxRef.current) return;
    const box = boxRef.current;
    const surface = canvasRef.current;
    const context = surface.getContext('2d')!;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let running = false;
    let inside = false;
    let x = 0, y = 0, smoothX = 0, smoothY = 0, scale = 0;
    let leaveTime = 0, leaveScale = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      running = false;
      context.clearRect(0, 0, surface.width, surface.height);
    };

    const render = (time: number) => {
      if (document.hidden) { stop(); return; }
      const rect = box.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) { stop(); return; }
      const dpr = Math.min(devicePixelRatio, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (surface.width !== w || surface.height !== h) { surface.width = w; surface.height = h; }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, rect.width, rect.height);
      const mouseX = x - rect.left;
      const mouseY = y - rect.top;
      smoothX += (mouseX - smoothX) * .1;
      smoothY += (mouseY - smoothY) * .1;
      if (inside) {
        const target = 1 + Math.max(Math.abs(mouseX - smoothX), Math.abs(mouseY - smoothY)) / 100;
        scale += (target - scale) * .1;
      } else {
        scale = leaveScale * Math.pow(1 - Math.min(1, (time - leaveTime) / 600), 4);
      }
      if (scale > 0 && revealRef.current?.complete && revealRef.current.naturalWidth) {
        context.drawImage(revealRef.current, 0, 0, rect.width, rect.height);
        context.save();
        context.globalCompositeOperation = 'destination-in';
        context.beginPath();
        context.arc(smoothX, smoothY, 60 * scale, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      if (!inside && time - leaveTime >= 600) { stop(); return; }
      frame = requestAnimationFrame(render);
    };

    const enter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || media.matches) return;
      inside = true;
      x = event.clientX;
      y = event.clientY;
      const rect = box.getBoundingClientRect();
      smoothX = x - rect.left;
      smoothY = y - rect.top;
      if (!running) { running = true; frame = requestAnimationFrame(render); }
    };
    const move = (event: PointerEvent) => { x = event.clientX; y = event.clientY; };
    const leave = () => { inside = false; leaveTime = performance.now(); leaveScale = scale; };

    box.addEventListener('pointerenter', enter);
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerleave', leave);
    media.addEventListener('change', stop);
    return () => {
      stop();
      box.removeEventListener('pointerenter', enter);
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerleave', leave);
      media.removeEventListener('change', stop);
    };
  }, [reveal]);

  const aspect = ratio ? `${100 / ratio}` : `${image.width} / ${image.height}`;
  return (
    <div ref={boxRef} className={`project-media-box${className ? ` ${className}` : ''}`} style={{ aspectRatio: aspect, backgroundImage: `url(${image.blurDataURL})` }}>
      <Image
        className={`project-media-img${loaded ? ' is-loaded' : ''}`}
        onLoad={() => setLoaded(true)}
        src={image.src}
        width={image.width}
        height={image.height}
        alt={image.alt || ''}
        sizes={sizes}
        preload={preload}
        draggable={false}
      />
      {reveal && (
        <>
          <Image ref={revealRef} className="project-reveal-source" src={reveal.src} width={reveal.width} height={reveal.height} alt="" aria-hidden="true" sizes={sizes} draggable={false} />
          <canvas ref={canvasRef} aria-hidden="true" />
        </>
      )}
    </div>
  );
}

export function AutoplayVideo({ src, poster, ratio = 56.25, sizes }: { src: string; poster: MediaImage | null; ratio?: number; sizes: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const onPlaying = () => setReady(true);
    video.addEventListener('playing', onPlaying);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && !reduced.matches) {
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });
    observer.observe(video);
    return () => {
      video.removeEventListener('playing', onPlaying);
      observer.disconnect();
      video.pause();
    };
  }, []);

  return (
    <div className="project-media-box" style={{ aspectRatio: `${100 / ratio}`, backgroundImage: poster ? `url(${poster.blurDataURL})` : undefined }}>
      <video ref={videoRef} src={src} loop muted playsInline preload="metadata" />
      {poster && (
        <div className={`project-video-poster${ready ? ' is-hidden' : ''}`}>
          <Image src={poster.src} width={poster.width} height={poster.height} alt={poster.alt || ''} sizes={sizes} draggable={false} />
        </div>
      )}
    </div>
  );
}

export function VimeoEmbed({ videoId, poster }: { videoId: string; poster: MediaImage | null }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="project-vimeo">
      {playing && (
        <iframe
          className="project-vimeo-iframe"
          src={`https://player.vimeo.com/video/${videoId}?autoplay=1`}
          title="Project video"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      )}
      <div className={`project-vimeo-cover${playing ? ' is-hidden' : ''}`} style={poster ? { backgroundImage: `url(${poster.blurDataURL})` } : undefined}>
        {poster && <Image src={poster.src} width={poster.width} height={poster.height} alt={poster.alt || 'Video cover'} sizes="(max-width: 767px) 93vw, 84vw" draggable={false} />}
        <button type="button" className="project-vimeo-play" aria-label="Play video" onClick={() => setPlaying(true)} />
      </div>
    </div>
  );
}

export function ProjectGallery({ items }: { items: MediaImage[] }) {
  const [index, setIndex] = useState(0);
  const [cursorDir, setCursorDir] = useState<'prev' | 'next' | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, active: false });

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    let frame = 0;
    const render = () => {
      const p = posRef.current;
      p.x += (p.tx - p.x) * .1;
      p.y += (p.ty - p.y) * .1;
      cursor.style.transform = `translate3d(${Math.round(p.x * 100) / 100}px, ${Math.round(p.y * 100) / 100}px, 0)`;
      if (p.active) frame = requestAnimationFrame(render);
      else frame = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const p = posRef.current;
      p.tx = e.clientX;
      p.ty = e.clientY;
      if (!p.active) { p.x = e.clientX; p.y = e.clientY; p.active = true; }
      if (!frame) frame = requestAnimationFrame(render);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  if (!items.length) return null;
  const total = items.length;
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));

  return (
    <div className="project-gallery">
      <div className="project-gallery-stage" style={{ backgroundImage: `url(${items[index].blurDataURL})` }}>
        {items.map((img, i) => (
          <Image
            key={img.src}
            className={`project-gallery-slide${i === index ? ' is-active' : ''}`}
            src={img.src}
            width={img.width}
            height={img.height}
            alt={img.alt || `Slide ${i + 1} of ${total}`}
            sizes="(max-width: 767px) 93vw, 84vw"
            draggable={false}
          />
        ))}
        <button
          type="button"
          className="project-gallery-hit is-prev"
          aria-label="Previous slide"
          onClick={() => setIndex((index - 1 + total) % total)}
          onPointerEnter={e => { if (e.pointerType === 'mouse') setCursorDir('prev'); }}
          onPointerLeave={() => setCursorDir(dir => (dir === 'prev' ? null : dir))}
        />
        <button
          type="button"
          className="project-gallery-hit is-next"
          aria-label="Next slide"
          onClick={() => setIndex((index + 1) % total)}
          onPointerEnter={e => { if (e.pointerType === 'mouse') setCursorDir('next'); }}
          onPointerLeave={() => setCursorDir(dir => (dir === 'next' ? null : dir))}
        />
      </div>
      <div className="project-gallery-legend small" aria-live="polite">
        <span>{pad(index + 1)}</span> / <span>{pad(total)}</span>
      </div>
      <div ref={cursorRef} className={`project-gallery-cursor${cursorDir ? ` is-active is-${cursorDir}` : ''}`} aria-hidden="true">
        <div className="project-gallery-cursor-circle">
          <Image className="project-gallery-cursor-arrow" src="/images/cursor-arrow.svg" width={16.6} height={51.7} alt="" unoptimized />
        </div>
      </div>
    </div>
  );
}

export function AudioPlayer({ src, color, playerRef }: { src: string; color: string; playerRef: React.RefObject<HTMLDivElement | null> }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const canvas = waveRef.current!;
    const ctx = canvas.getContext('2d')!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = 16, h = 10;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let time = 0;
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      const amp = h / 2 - 2;
      for (let x = 0; x <= w; x++) {
        const y = h / 2 + amp * Math.sin((x + time) / 2);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    draw();

    if (playing && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const loop = () => {
        time += 0.3;
        draw();
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    }
    return () => { if (frame) cancelAnimationFrame(frame); };
  }, [playing]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) audio.pause();
    else void audio.play().catch(() => {});
  };

  return (
    <div ref={playerRef} className="project-player" style={{ color }}>
      <button type="button" className={`project-player-btn text${playing ? ' is-playing' : ''}`} onClick={toggle} aria-pressed={playing}>
        <span className="project-player-icon" aria-hidden="true">
          <span className="project-player-play" />
          <span className="project-player-pause" />
        </span>
        <span className="project-player-label">LISTEN</span>
        <span className="project-player-wave" aria-hidden="true"><canvas ref={waveRef} /></span>
      </button>
      <audio ref={audioRef} src={src} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    </div>
  );
}
