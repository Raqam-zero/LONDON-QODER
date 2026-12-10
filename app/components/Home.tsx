'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import Hero from './Hero';
import ProjectShowcase from './ProjectShowcase';
import Navigation from './Navigation';
import Footer from './Footer';
import type { createScene } from '../lib/scene';

export default function Home() {
  const locale = useLocale();
  const tHero = useTranslations('hero');
  const tCookie = useTranslations('cookie');
  const tShowcase = useTranslations('showcase');
  const root = useRef<HTMLDivElement>(null);
  const gradient = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Awaited<ReturnType<typeof createScene>> | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [cookies, setCookies] = useState(false);
  const openedScroll = useRef(0);
  const heroLinesRef = useRef<[string, string, string]>([tHero('line1'), tHero('line2'), tHero('line3')]);
  const localeRef = useRef(locale);

  const line1 = tHero('line1');
  const line2 = tHero('line2');
  const line3 = tHero('line3');

  useEffect(() => {
    heroLinesRef.current = [line1, line2, line3];
    localeRef.current = locale;
    scene.current?.setHeroLines([line1, line2, line3], locale);
  }, [line1, line2, line3, locale]);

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
        heroLinesRef.current,
        localeRef.current,
      );
      if (cancelled) {
        instance.destroy();
        return;
      }
      scene.current = instance;
      root.current!.classList.add('is-ready');
      setReady(true);
      setCookies(localStorage.getItem('monopo-cookie-accepted') !== 'yes');
    };
    void initialize();
    return () => {
      cancelled = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && (!visible || Math.abs(scrollY - openedScroll.current) > innerHeight / 2)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        root.current?.querySelector<HTMLButtonElement>('.menu-button')?.focus();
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
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const first = root.current?.querySelector<HTMLAnchorElement>('.menu-panel a');
    first?.focus();
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const links = Array.from(root.current!.querySelectorAll<HTMLElement>('.menu-panel a,.menu-button'));
      const index = links.indexOf(document.activeElement as HTMLElement);
      if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === links.length - 1)) {
        event.preventDefault();
        links[event.shiftKey ? links.length - 1 : 0].focus();
      }
    };
    window.addEventListener('keydown', onTab);
    return () => window.removeEventListener('keydown', onTab);
  }, [menuOpen]);

  const toggleMenu = () => {
    openedScroll.current = scrollY;
    setMenuOpen(value => !value);
  };
  const closeMenu = () => {
    setMenuOpen(false);
    root.current?.querySelector<HTMLButtonElement>('.menu-button')?.focus();
  };
  const acceptCookies = () => {
    localStorage.setItem('monopo-cookie-accepted', 'yes');
    setCookies(false);
  };

  return (
    <div className="site" ref={root}>
      <canvas className="gradient-canvas" ref={gradient} aria-hidden="true" />
      <canvas className="scene-canvas" ref={canvas} aria-hidden="true" />
      <Navigation open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <Hero onScroll={() => scene.current?.scrollTo(scene.current.height(), 0.6)} />
        <ProjectShowcase active={active} />
      </main>
      <Footer onTop={() => scene.current?.scrollTo(0, 1.2)} />
      <div className={`cookie-banner${cookies ? ' is-active' : ''}`} role="region" aria-label={tCookie('ariaLabel')} inert={!cookies}>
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
