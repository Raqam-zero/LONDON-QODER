'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import Lenis from 'lenis';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLocalizedServicesData } from '../lib/localizedData';
import type { GradientOptions } from '../lib/gradient';
import { useAppLocale } from './LocaleProvider';
import Footer from './Footer';
import Navigation from './Navigation';
import ServicesAwards from './ServicesAwards';
import ServicesCallUs from './ServicesCallUs';
import ServicesClients from './ServicesClients';
import ServicesContact from './ServicesContact';
import ServicesIntro from './ServicesIntro';
import ServicesPoints from './ServicesPoints';
import ServicesWorks from './ServicesWorks';

function documentTop(element: HTMLElement) {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

export default function Services() {
  const { locale } = useAppLocale();
  const t = useTranslations('services');
  const tCookie = useTranslations('cookie');
  const servicesData = useMemo(() => getLocalizedServicesData(locale), [locale]);
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursorActiveRef = useRef(false);
  const cursorPos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const openedScroll = useRef(0);
  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [cursorActive, setCursorActive] = useState(false);

  const onProjectCursorEnter = useCallback(() => {
    cursorActiveRef.current = true;
    setCursorActive(true);
  }, []);

  const onProjectCursorLeave = useCallback(() => {
    cursorActiveRef.current = false;
    setCursorActive(false);
  }, []);

  useEffect(() => {
    const element = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    element.classList.add(touch ? 'is-touch' : 'is-pointer');

    let cancelled = false;
    let height = innerHeight;
    let width = innerWidth;
    element.style.setProperty('--stage-height', `${height}px`);

    const instance = new Lenis({ smoothWheel: !reduced.matches });
    lenis.current = instance;

    let cityMetrics: { track: HTMLElement; triggerTop: number; triggerBottom: number }[] = [];

    const measureCities = () => {
      const nodes = [...element.querySelectorAll<HTMLElement>('[data-cities-parallax="true"]')];
      cityMetrics = nodes
        .map(node => {
          const track = node.firstElementChild as HTMLElement | null;
          if (!track) return null;
          const offsetTop = documentTop(node);
          const triggerTop = offsetTop - innerHeight;
          const triggerBottom = triggerTop + innerHeight + node.offsetHeight;
          return { track, triggerTop, triggerBottom };
        })
        .filter((item): item is { track: HTMLElement; triggerTop: number; triggerBottom: number } => item !== null);
    };

    const onScroll = () => {
      const scroll = touch ? scrollY : instance.animatedScroll;
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && Math.abs(scrollY - openedScroll.current) > innerHeight / 2) {
        setMenuOpen(false);
      }

      if (!reduced.matches) {
        for (const item of cityMetrics) {
          if (scroll >= item.triggerTop && scroll < item.triggerBottom) {
            const offset = Math.round(0.2 * (scroll - item.triggerTop) * 100) / 100;
            item.track.style.transform = `translateX(${-offset}px) translateZ(0)`;
          }
        }
      }

      if (!touch && !reduced.matches) {
        const footer = element.querySelector<HTMLElement>('.footer');
        const inner = element.querySelector<HTMLElement>('.footer-inner');
        if (footer && inner) {
          const y = Math.min(0, 0.5 * (scroll - footer.offsetTop + innerHeight - inner.offsetHeight));
          inner.style.transform = `translate3d(0,${Math.round(y * 100) / 100}px,0)`;
        }
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (touch) return;
      cursorPos.current.tx = event.clientX;
      cursorPos.current.ty = event.clientY;
      if (!cursorActiveRef.current) {
        cursorPos.current.x = event.clientX;
        cursorPos.current.y = event.clientY;
      }
    };

    const resize = () => {
      if (!touch || width !== innerWidth) height = innerHeight;
      width = innerWidth;
      element.style.setProperty('--stage-height', `${height}px`);
      instance.resize();
      measureCities();
      onScroll();
    };

    const motionChange = () => {
      instance.options.smoothWheel = !reduced.matches;
      if (reduced.matches) {
        element.querySelectorAll<HTMLElement>('.footer-inner, [data-cities-parallax="true"] > *').forEach(node => {
          node.style.removeProperty('transform');
        });
      }
      onScroll();
    };

    const bodyObserver = new ResizeObserver(() => {
      instance.resize();
      measureCities();
      onScroll();
    });
    bodyObserver.observe(document.body);

    instance.on('scroll', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', resize);
    reduced.addEventListener('change', motionChange);

    let frame = 0;
    const render = (time: number) => {
      if (!document.hidden) {
        instance.raf(time);
        if (!touch && cursorRef.current) {
          cursorPos.current.x += (cursorPos.current.tx - cursorPos.current.x) * 0.1;
          cursorPos.current.y += (cursorPos.current.ty - cursorPos.current.y) * 0.1;
          cursorRef.current.style.transform = `translate3d(${Math.round(cursorPos.current.x * 100) / 100}px,${Math.round(cursorPos.current.y * 100) / 100}px,0)`;
        }
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      element.classList.add('is-ready');
      setReady(true);
      setCookies(localStorage.getItem('monopo-cookie-accepted') !== 'yes');
      measureCities();
      onScroll();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      bodyObserver.disconnect();
      instance.destroy();
      lenis.current = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', motionChange);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const selector = menuVisible ? '.menu-panel a' : '.site-header .header-inner a';
    root.current?.querySelector<HTMLElement>(selector)?.focus();
    const onKey = (event: KeyboardEvent) => {
      const control = root.current?.querySelector<HTMLButtonElement>(menuVisible ? '.menu-button' : '.work-header-toggle');
      if (!control) return;
      if (event.key === 'Escape') {
        setMenuOpen(false);
        control.focus();
      }
      if (event.key === 'Tab') {
        const items = [...(root.current?.querySelectorAll<HTMLElement>(selector) ?? []), control];
        const index = items.indexOf(document.activeElement as HTMLElement);
        if (event.shiftKey && index <= 0) {
          event.preventDefault();
          items.at(-1)?.focus();
        } else if (!event.shiftKey && index === items.length - 1) {
          event.preventDefault();
          items[0]?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, menuVisible]);

  const scrollTo = (target: number, duration = 0.6) =>
    lenis.current?.scrollTo(target, {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration,
      easing: t => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
    });

  const toggleMenu = () => {
    openedScroll.current = scrollY;
    setMenuOpen(value => !value);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    root.current?.querySelector<HTMLButtonElement>(menuVisible ? '.menu-button' : '.work-header-toggle')?.focus();
  };

  const acceptCookies = () => {
    localStorage.setItem('monopo-cookie-accepted', 'yes');
    setCookies(false);
  };

  const gradientOptions: GradientOptions = {
    ...servicesData.hero.gradient,
    colorOffset: [servicesData.hero.gradient.colorOffset[0], servicesData.hero.gradient.colorOffset[1]],
    transformPosition: [servicesData.hero.gradient.transformPosition[0], servicesData.hero.gradient.transformPosition[1]],
  };

  return (
    <div ref={root} className="site services-page">
      <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <ServicesIntro
          lineOne={servicesData.hero.lineOne}
          lineTwo={servicesData.hero.lineTwo}
          baseline={servicesData.hero.baseline}
          gradient={gradientOptions}
          onScroll={() => scrollTo(innerHeight, 0.6)}
        />
        <ServicesPoints
          text={servicesData.intro.text}
          ctaLabel={servicesData.intro.ctaLabel}
          pillars={servicesData.intro.pillars}
        />
        <ServicesCallUs
          citiesText={servicesData.citiesText}
          callUs={servicesData.callUs}
          onProjectCursorEnter={onProjectCursorEnter}
          onProjectCursorLeave={onProjectCursorLeave}
        />
        <ServicesWorks />
        <ServicesClients title={servicesData.clients.title} logos={servicesData.clients.logos} />
        <ServicesAwards
          title={servicesData.awards.title}
          baseline={servicesData.awards.baseline}
          items={servicesData.awards.items}
        />
        <ServicesContact
          title={servicesData.contact.title}
          text={servicesData.contact.text}
          emailLabel={servicesData.contact.emailLabel}
          emailHref={servicesData.contact.emailHref}
          ctaLabel={servicesData.contact.ctaLabel}
        />
      </main>
      <Footer onTop={() => scrollTo(0, 1.2)} />
      <div
        ref={cursorRef}
        className={`project-cursor services-cursor${cursorActive ? ' is-active' : ''}`}
        aria-hidden="true"
      >
        <div className="project-cursor-circle">
          <span className="text">
            {t('viewProjectLine1')}
            <br />
            {t('viewProjectLine2')}
            <br />→
          </span>
        </div>
      </div>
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
          <button type="button" className="pill" onClick={acceptCookies}>
            <span>{tCookie('accept')}</span>
          </button>
        </div>
      </div>
      <div className={`preloader${ready ? ' is-finished' : ''}`} aria-hidden="true">
        <Image src="/images/monopo-logo.svg" alt="" width={158} height={27.81} unoptimized preload />
      </div>
    </div>
  );
}
