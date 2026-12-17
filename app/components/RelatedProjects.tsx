'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { gsap } from 'gsap';
import { useEffect, useRef } from 'react';
import type * as Pixi from 'pixi.js';
import type { CaseStudyProject } from '../lib/caseStudies';
import { isTouchOnlyDevice } from '../lib/device';
import WorkType from './WorkType';

export default function RelatedProjects({
  projects,
  darkTheme = false,
}: {
  projects: CaseStudyProject[];
  darkTheme?: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (projects.length === 0) return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = isTouchOnlyDevice();
    if (touch || reduced) return;

    let cancelled = false;
    let app: Pixi.Application | undefined;
    let sprites: Pixi.Sprite[] = [];
    let imageGroup: Pixi.Container | undefined;
    let frame = 0;
    let activeHover = false;
    const target = { x: section.offsetWidth / 2, y: section.offsetHeight / 2 };
    const smooth = { ...target };

    const fitContain = (srcW: number, srcH: number, maxW: number, maxH: number) => {
      const ratio = Math.min(maxW / srcW, maxH / srcH);
      return { width: srcW * ratio, height: srcH * ratio };
    };

    const resize = () => {
      if (!app) return;
      const w = section.offsetWidth;
      const h = section.offsetHeight;
      app.renderer.resize(w, h);
      sprites.forEach(sprite => {
        const size = fitContain(1200, 1435, (w / 24) * 5, h);
        sprite.width = size.width;
        sprite.height = size.height;
      });
    };

    const render = () => {
      frame = 0;
      if (cancelled || !app || !imageGroup) return;
      smooth.x += (target.x - smooth.x) * .1;
      smooth.y += (target.y - smooth.y) * .1;
      imageGroup.position.set(smooth.x, smooth.y);
      app.renderer.render(app.stage);
      if (activeHover || Math.abs(target.x - smooth.x) > .2 || Math.abs(target.y - smooth.y) > .2) {
        frame = requestAnimationFrame(render);
      }
    };

    const schedule = () => {
      if (!frame && !cancelled && app) frame = requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      target.x = event.clientX - rect.left;
      target.y = event.clientY - rect.top;
      schedule();
    };

    const onEnter = (event: Event) => {
      const idx = Number((event.currentTarget as HTMLElement).dataset.index);
      const sprite = sprites[idx];
      if (!sprite) return;
      activeHover = true;
      sprites.forEach((s, i) => { if (i !== idx) s.visible = false; });
      sprite.visible = true;
      gsap.killTweensOf(sprite);
      gsap.fromTo(sprite, { alpha: 0 }, {
        duration: .6,
        alpha: 1,
        ease: 'power3.out',
        onUpdate: schedule,
      });
      schedule();
    };

    const onLeave = (event: Event) => {
      const idx = Number((event.currentTarget as HTMLElement).dataset.index);
      const sprite = sprites[idx];
      if (sprite) sprite.visible = false;
      activeHover = sprites.some(s => s.visible);
      schedule();
    };

    const links = Array.from(section.querySelectorAll<HTMLElement>('[data-index]'));
    let resizeObserver: ResizeObserver | undefined;

    void (async () => {
      const testGl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
      if (!testGl) return;
      testGl.getExtension('WEBGL_lose_context')?.loseContext();
      const PIXI = await import('pixi.js');
      if (cancelled) return;
      PIXI.utils.skipHello();
      const urls = ['/images/4226-bump.jpg', ...projects.map(p => p.thumbnail?.src || '').filter(Boolean)];
      const textures = await Promise.all(urls.map(async url => {
        const img = new window.Image();
        img.src = url;
        await img.decode();
        return PIXI.Texture.from(img);
      }));
      if (cancelled) { textures.forEach(t => t.destroy(true)); return; }

      const w = section.offsetWidth;
      const h = section.offsetHeight;
      app = new PIXI.Application({
        view: canvas,
        width: w,
        height: h,
        resolution: Math.min(devicePixelRatio || 1, 2),
        autoDensity: true,
        backgroundAlpha: 0,
        autoStart: false,
      });
      const effectContainer = new PIXI.Container();
      const bounds = new PIXI.Graphics().beginFill(0xff0000).drawRect(0, 0, w, h).endFill();
      bounds.alpha = 0;
      effectContainer.addChild(bounds);
      imageGroup = new PIXI.Container();
      imageGroup.position.set(w / 2, h / 2);
      effectContainer.addChild(imageGroup);

      sprites = textures.slice(1).map(tex => {
        const sprite = new PIXI.Sprite(tex);
        sprite.anchor.set(.5);
        const size = fitContain(1200, 1435, (w / 24) * 5, h);
        sprite.width = size.width;
        sprite.height = size.height;
        sprite.visible = false;
        imageGroup!.addChild(sprite);
        return sprite;
      });

      const bumpSprite = new PIXI.Sprite(textures[0]);
      bumpSprite.scale.set(2.5, 2.5);
      bumpSprite.texture.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT;
      const filter = new PIXI.filters.DisplacementFilter(bumpSprite);
      filter.padding = 60;
      filter.scale.set(60, 60);
      app.stage.addChild(bumpSprite);
      app.stage.addChild(effectContainer);
      effectContainer.filters = [filter];
      app.renderer.render(app.stage);

      section.addEventListener('pointermove', onPointerMove, { passive: true });
      links.forEach(link => {
        link.addEventListener('pointerenter', onEnter);
        link.addEventListener('pointerleave', onLeave);
      });
      resizeObserver = new ResizeObserver(() => {
        if (!app) return;
        bounds.clear().beginFill(0xff0000).drawRect(0, 0, section.offsetWidth, section.offsetHeight).endFill();
        resize();
        app.renderer.render(app.stage);
      });
      resizeObserver.observe(section);
    })();

    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      links.forEach(link => {
        link.removeEventListener('pointerenter', onEnter);
        link.removeEventListener('pointerleave', onLeave);
      });
      sprites.forEach(s => gsap.killTweensOf(s));
      app?.destroy(false, { children: true, texture: true, baseTexture: true });
    };
  }, [projects]);

  const t = useTranslations('caseStudy');

  return (
    <section ref={sectionRef} className="project-related container" aria-labelledby={projects.length > 0 ? 'discover-more-heading' : undefined}>
      {projects.length > 0 && <canvas ref={canvasRef} className="project-related-canvas" aria-hidden="true" />}
      <div className="project-related-inner">
        {projects.length > 0 && (
          <>
            <h2 id="discover-more-heading" className="micro project-related-heading">{t('discoverMore')}</h2>
            <p className="project-related-list h2">
              {projects.map((item, idx) => (
                <span key={item.uid} className="project-related-item">
                  <Link href={`/work/${item.uid}`} data-index={idx}>
                    <WorkType text={item.title} />
                  </Link>
                </span>
              ))}
            </p>
          </>
        )}
        <Link href="/work" className={`pill${darkTheme ? '' : ' is-black'} is-inverse`}>
          <span>←</span>
          <span>{t('backToWork')}</span>
        </Link>
      </div>
    </section>
  );
}
