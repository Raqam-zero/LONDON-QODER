'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import Lenis from 'lenis';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLocalizedCatalogData } from '../lib/localizedData';
import { useAppLocale } from './LocaleProvider';
import Navigation from './Navigation';
import Footer from './Footer';
import WorkIntro from './WorkIntro';
import WorkCard from './WorkCard';
import WorkCollections from './WorkCollections';
import WorkFilters from './WorkFilters';

export default function Work() {
  const { locale } = useAppLocale();
  const t = useTranslations('work');
  const tCookie = useTranslations('cookie');
  const catalog = useMemo(() => getLocalizedCatalogData(locale), [locale]);
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const filterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedScroll = useRef(0);
  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState('');
  const [filtering, setFiltering] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const filtered = catalog.projects.filter(project => !category || project.categories.includes(category));
  useEffect(() => {
    const element = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    element.classList.add(touch ? 'is-touch' : 'is-pointer');
    let cancelled = false;
    let height = innerHeight, width = innerWidth;
    element.style.setProperty('--stage-height', `${height}px`);
    const instance = new Lenis({ smoothWheel: !reduced.matches });
    lenis.current = instance;
    const onScroll = () => {
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && Math.abs(scrollY - openedScroll.current) > innerHeight / 2) setMenuOpen(false);
      if (!touch && !reduced.matches) {
        element.querySelectorAll<HTMLElement>('.work-catalog .work-card:nth-child(even) .work-card-inner').forEach(card => { card.style.transform = `translate3d(0,${-0.1 * instance.animatedScroll}px,0)`; });
        const footer = element.querySelector<HTMLElement>('.footer')!;
        const inner = element.querySelector<HTMLElement>('.footer-inner')!;
        const y = Math.min(0, 0.5 * (instance.animatedScroll - footer.offsetTop + innerHeight - inner.offsetHeight));
        inner.style.transform = `translate3d(0,${Math.round(y * 100) / 100}px,0)`;
      }
    };
    const resize = () => {
      if (!touch || width !== innerWidth) height = innerHeight;
      width = innerWidth; element.style.setProperty('--stage-height', `${height}px`); instance.resize(); onScroll();
    };
    const motionChange = () => {
      instance.options.smoothWheel = !reduced.matches;
      if (reduced.matches) element.querySelectorAll<HTMLElement>('.work-card-inner,.footer-inner').forEach(card => card.style.removeProperty('transform'));
      onScroll();
    };
    const bodyObserver = new ResizeObserver(() => { instance.resize(); onScroll(); });
    bodyObserver.observe(document.body);
    instance.on('scroll', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', resize); reduced.addEventListener('change', motionChange);
    let frame = 0;
    const render = (time: number) => { if (!document.hidden) instance.raf(time); frame = requestAnimationFrame(render); };
    frame = requestAnimationFrame(render);
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      element.classList.add('is-ready'); setReady(true); setCookies(localStorage.getItem('monopo-cookie-accepted') !== 'yes'); onScroll();
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); bodyObserver.disconnect(); instance.destroy(); lenis.current = null; window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', resize); reduced.removeEventListener('change', motionChange); if (filterTimer.current) clearTimeout(filterTimer.current); };
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const selector = menuVisible ? '.menu-panel a' : '.site-header .header-inner a';
    root.current!.querySelector<HTMLElement>(selector)?.focus();
    const onKey = (event: KeyboardEvent) => {
      const control = root.current!.querySelector<HTMLButtonElement>(menuVisible ? '.menu-button' : '.work-header-toggle')!;
      if (event.key === 'Escape') { setMenuOpen(false); control.focus(); }
      if (event.key === 'Tab') {
        const items = [...root.current!.querySelectorAll<HTMLElement>(selector), control];
        const index = items.indexOf(document.activeElement as HTMLElement);
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)!.focus(); }
        else if (!event.shiftKey && index === items.length - 1) { event.preventDefault(); items[0].focus(); }
      }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, menuVisible]);
  const scrollTo = (target: number, duration = 0.6) => lenis.current?.scrollTo(target, { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration, easing: tVal => tVal < 0.5 ? 8 * tVal ** 4 : 1 - (-2 * tVal + 2) ** 4 / 2 });
  const changeCategory = (value: string) => {
    if (filterTimer.current) clearTimeout(filterTimer.current);
    setSelected(value); setFiltering(true); scrollTo(innerHeight * 0.65);
    filterTimer.current = setTimeout(() => { setCategory(value); setFiltering(false); requestAnimationFrame(() => { lenis.current?.resize(); window.dispatchEvent(new Event('scroll')); }); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800);
  };
  const toggleMenu = () => { openedScroll.current = scrollY; setMenuOpen(value => !value); };
  const closeMenu = () => { setMenuOpen(false); root.current?.querySelector<HTMLButtonElement>(menuVisible ? '.menu-button' : '.work-header-toggle')?.focus(); };
  const acceptCookies = () => { localStorage.setItem('monopo-cookie-accepted', 'yes'); setCookies(false); };
  return (
    <div ref={root} className="site work-page">
      <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <WorkIntro onScroll={() => scrollTo(innerHeight * 0.65)} />
        <section className="work-catalog container" id="all-projects" aria-label={t('allProjectsAria')}>
          <div className="row">
            <aside className="col work-sidebar">
              <WorkFilters category={category} selected={selected} onChange={changeCategory} />
            </aside>
            <div className="col work-project-column">
              <div className={`row work-project-grid${filtering ? ' is-filtering' : ''}`} aria-busy={filtering}>
                {filtered.map(project => <WorkCard key={project.uid} project={project} />)}
              </div>
              <p className="work-sr-only" role="status">{t('projectsCount', { count: filtered.length })}</p>
            </div>
          </div>
        </section>
        <WorkCollections />
      </main>
      <Footer onTop={() => scrollTo(0, 1.2)} />
      <div className={`cookie-banner${cookies ? ' is-active' : ''}`} role="region" aria-label={tCookie('ariaLabel')} inert={!cookies}>
        <div className="cookie-inner text">
          <p>{tCookie('text')}<br /><a href="https://monopolondon.cdn.prismic.io/monopolondon/15c780b4-65bd-44e6-affe-2c90529c046c_Cookie-Policy-monopo.london.pdf" target="_blank" rel="noopener noreferrer">{tCookie('learnMore')}</a></p>
          <button className="pill" onClick={acceptCookies}><span>{tCookie('accept')}</span></button>
        </div>
      </div>
      <div className={`preloader${ready ? ' is-finished' : ''}`} aria-hidden="true">
        <Image src="/images/monopo-logo.svg" alt="" width={158} height={27.81} unoptimized preload />
      </div>
    </div>
  );
}
