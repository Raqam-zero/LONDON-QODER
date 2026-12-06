'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import catalog from '../../public/work/catalog.json';
import WorkType from './WorkType';

type CatalogProject = (typeof catalog.projects)[number];

function RecentWorkCard({ project, index }: { project: CatalogProject; index: number }) {
  const [loaded, setLoaded] = useState(false);
  const imageBox = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reveal = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const box = imageBox.current;
    const surface = canvas.current;
    if (!box || !surface) return;
    const context = surface.getContext('2d');
    if (!context) return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let running = false;
    let inside = false;
    let x = 0;
    let y = 0;
    let smoothX = 0;
    let smoothY = 0;
    let scale = 0;
    let leaveTime = 0;
    let leaveScale = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      running = false;
      context.clearRect(0, 0, surface.width, surface.height);
      surface.dataset.radius = '0';
    };

    const render = (time: number) => {
      if (document.hidden) {
        stop();
        return;
      }
      const rect = box.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) {
        stop();
        return;
      }
      const ratio = Math.min(devicePixelRatio, 2);
      const width = Math.max(1, Math.round(rect.width * ratio));
      const height = Math.max(1, Math.round(rect.height * ratio));
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, rect.width, rect.height);
      const mouseX = x - rect.left;
      const mouseY = y - rect.top;
      smoothX += (mouseX - smoothX) * 0.1;
      smoothY += (mouseY - smoothY) * 0.1;
      if (inside) {
        const target = 1 + Math.max(Math.abs(mouseX - smoothX), Math.abs(mouseY - smoothY)) / 100;
        scale += (target - scale) * 0.1;
      } else {
        scale = leaveScale * Math.pow(1 - Math.min(1, (time - leaveTime) / 600), 4);
      }
      if (scale > 0 && reveal.current?.complete && reveal.current.naturalWidth) {
        context.drawImage(reveal.current, 0, 0, rect.width, rect.height);
        context.save();
        context.globalCompositeOperation = 'destination-in';
        context.beginPath();
        context.arc(smoothX, smoothY, 60 * scale, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      surface.dataset.radius = String(60 * scale);
      if (!inside && time - leaveTime >= 600) {
        stop();
        return;
      }
      frame = requestAnimationFrame(render);
    };

    const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    const enter = (event: PointerEvent) => {
      if (touch || event.pointerType !== 'mouse' || media.matches) return;
      inside = true;
      x = event.clientX;
      y = event.clientY;
      const rect = box.getBoundingClientRect();
      smoothX = x - rect.left;
      smoothY = y - rect.top;
      if (!running) {
        running = true;
        frame = requestAnimationFrame(render);
      }
    };
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
    };
    const leave = () => {
      inside = false;
      leaveTime = performance.now();
      leaveScale = scale;
    };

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
  }, []);

  return (
    <Link
      href={`/work/${project.uid}`}
      className={`col services-works-item${index > 0 ? ' is-offset' : ''}`}
      draggable={false}
    >
      <div
        ref={imageBox}
        className="services-works-item-img"
        style={{ backgroundImage: `url(${project.image.blurDataURL})` }}
      >
        <Image
          src={project.image.src}
          width={project.image.width}
          height={project.image.height}
          alt={project.title}
          sizes="(max-width: 767px) 75vw, (max-width: 979px) 30vw, 24vw"
          placeholder="blur"
          blurDataURL={project.image.blurDataURL}
          onLoad={() => setLoaded(true)}
          className={`services-works-cover${loaded ? ' is-loaded' : ''}`}
          draggable={false}
        />
        <Image
          ref={reveal}
          src={project.reveal.src}
          width={project.reveal.width}
          height={project.reveal.height}
          alt=""
          aria-hidden="true"
          sizes="(max-width: 767px) 75vw, (max-width: 979px) 30vw, 24vw"
          className="services-works-reveal"
          draggable={false}
        />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="services-works-item-info">
        <ul className="services-works-categories micro">
          {project.categories.map(uid => (
            <li key={uid}>{catalog.categories.find(category => category.uid === uid)?.name ?? uid}</li>
          ))}
        </ul>
        <h3 className="services-works-item-title services-h4">
          <WorkType text={project.title} />
        </h3>
      </div>
    </Link>
  );
}

export default function ServicesWorks() {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef({ active: false, moved: false, startX: 0, startScroll: 0 });
  const recentProjects = catalog.projects.slice(0, 3);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 768 || event.pointerType === 'touch') return;
    const slider = sliderRef.current;
    if (!slider) return;
    dragState.current = { active: true, moved: false, startX: event.pageX, startScroll: slider.scrollLeft };
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const slider = sliderRef.current;
    if (!slider) return;
    const delta = event.pageX - dragState.current.startX;
    if (Math.abs(delta) > 10) dragState.current.moved = true;
    slider.scrollLeft = dragState.current.startScroll - delta;
  };

  const onPointerEnd = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setDragging(false);
  };

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      dragState.current.moved = false;
    }
  };

  return (
    <section className="services-works container" aria-labelledby="services-recent-work">
      <div className="row is-center">
        <div className="col services-works-wrap">
          <div className="services-works-head">
            <div className="row is-middle">
              <div className="col services-works-head-left">
                <h2 className="text">What we could do together</h2>
                <h3 id="services-recent-work" className="services-works-title h2">
                  <WorkType text="Recent work" />
                </h3>
              </div>
              <div className="col services-works-head-right">
                <Link href="/work" className="services-works-btn pill is-black">
                  <span>Discover all projects</span>
                  <span className="services-pill-arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>

          <div
            ref={sliderRef}
            className={`services-works-content row${dragging ? ' is-drag' : ''}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerLeave={onPointerEnd}
            onClickCapture={onClickCapture}
          >
            {recentProjects.map((project, index) => (
              <RecentWorkCard key={project.uid} project={project} index={index} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
