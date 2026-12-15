'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import Hero from './Hero';
import ProjectShowcase from './ProjectShowcase';
import { FuzzHeroHeader, FuzzMenuTrigger, FuzzSidebarDrawer } from './Navigation';
import Footer from './Footer';
import type { createScene } from '../lib/scene';

export default function Home() {
  const tCookie = useTranslations('cookie');
  const tShowcase = useTranslations('showcase');
  const tNav = useTranslations('nav');
  const root = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gradient = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Awaited<ReturnType<typeof createScene>> | null>(null);
  const [ready, setReady] = useState(false);
  const [sceneMode, setSceneMode] = useState<'is-canvas' | 'is-touch' | 'is-fallback' | ''>('');
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerAnimating, setDrawerAnimating] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cookies, setCookies] = useState(false);
  const savedScrollY = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      await new Promise<void>(resolve => queueMicrotask(resolve));
      if (cancelled) return;
      const { createScene } = await import('../lib/scene');
      const instance = await createScene(
        root.current!,
        gradient.current!,
        canvas.current!,
        setActive,
      );
      if (cancelled) {
        instance.destroy();
        return;
      }
      scene.current = instance;
      const el = root.current!;
      const detectedMode = el.classList.contains('is-canvas')
        ? 'is-canvas'
        : el.classList.contains('is-touch')
          ? 'is-touch'
          : 'is-fallback';
      setSceneMode(detectedMode);
      setReady(true);
      setCookies(localStorage.getItem('monopo-cookie-accepted') !== 'yes');
    };
    void initialize();
    return () => {
      cancelled = true;
      if (closeTimer.current) clearTimeout(closeTimer.current);
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  const openMenu = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    savedScrollY.current = window.scrollY;
    scene.current?.stop();
    setDrawerAnimating(true);
    requestAnimationFrame(() => {
      if (stageRef.current) stageRef.current.scrollTop = savedScrollY.current;
      setMenuOpen(true);
    });
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setDrawerAnimating(false);
      window.scrollTo(0, savedScrollY.current);
      setScrolled(savedScrollY.current > window.innerHeight * 0.45);
      scene.current?.start();
      closeTimer.current = null;
    }, 660);
  }, []);

  const toggleMenu = useCallback(() => {
    if (menuOpen) closeMenu();
    else openMenu();
  }, [menuOpen, closeMenu, openMenu]);

  useEffect(() => {
    const onScroll = () => {
      if (drawerAnimating) return;
      setScrolled(window.scrollY > window.innerHeight * 0.45);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menuOpen) {
        closeMenu();
        root.current?.querySelector<HTMLButtonElement>('.fuzz-menu-trigger')?.focus();
      }
    };
    queueMicrotask(onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerAnimating, menuOpen, closeMenu]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeBtn = root.current?.querySelector<HTMLButtonElement>('.fuzz-close-pill');
    closeBtn?.focus();
  }, [menuOpen]);

  const acceptCookies = () => {
    localStorage.setItem('monopo-cookie-accepted', 'yes');
    setCookies(false);
  };

  const siteClasses = [
    'site',
    ready ? 'is-ready' : '',
    sceneMode,
    drawerAnimating ? 'is-drawer-active' : '',
    menuOpen ? 'is-sidebar-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={siteClasses} ref={root}>
      {/* Full-viewport dark Fuzzpro sidebar revealed behind the tilted page stage */}
      <FuzzSidebarDrawer open={menuOpen} close={closeMenu} />

      {/* Viewport-fixed `= MENU` trigger that morphs into a floating 44x44 circle on scroll */}
      <FuzzMenuTrigger open={menuOpen} scrolled={scrolled} toggle={toggleMenu} />

      {/* Main page stage that smoothly tilts & shifts right when sidebar opens */}
      <div className="site-stage" ref={stageRef}>
        <canvas className="gradient-canvas" ref={gradient} aria-hidden="true" />
        <canvas className="scene-canvas" ref={canvas} aria-hidden="true" />
        <FuzzHeroHeader />
        <main>
          <Hero onScroll={() => scene.current?.scrollTo(scene.current.height(), 0.6)} />
          <ProjectShowcase active={active} />
        </main>
        <Footer onTop={() => scene.current?.scrollTo(0, 1.2)} />
        {menuOpen && (
          <button
            type="button"
            className="site-stage-shield"
            aria-label={tNav('closeNavigation')}
            onClick={closeMenu}
          />
        )}
      </div>

      <div className={`cookie-banner${cookies && !menuOpen ? ' is-active' : ''}`} role="region" aria-label={tCookie('ariaLabel')} inert={!cookies || menuOpen}>
        <div className="cookie-inner text">
          <p>
            {tCookie('text')}
            <br />
            <a
              href="https://monopolondon.cdn.prismic.io/monopolondon/15c780b4-65bd-44e6-affe-2c90529c046c_Cookie-Policy-monopo.london.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              {tCookie('learnMore')}
            </a>
          </p>
          <button className="pill" onClick={acceptCookies}>
            <span>{tCookie('accept')}</span>
          </button>
        </div>
      </div>
      <div className="project-cursor" aria-hidden="true">
        <div className="project-cursor-circle micro">
          {tShowcase('viewCaseStudyLine1')}
          <br />
          {tShowcase('viewCaseStudyLine2')}
          <br />→
        </div>
      </div>
      <div className={`preloader${ready ? ' is-finished' : ''}`} aria-hidden="true">
        <Image src="/images/monopo-logo.svg" alt="" width={158} height={27.81} unoptimized preload />
      </div>
    </div>
  );
}
