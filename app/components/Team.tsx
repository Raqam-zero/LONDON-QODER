'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import Lenis from 'lenis';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getLocalizedTeamData } from '../lib/localizedData';
import type { GradientOptions } from '../lib/gradient';
import { useAppLocale } from './LocaleProvider';
import Footer from './Footer';
import Navigation from './Navigation';
import TeamCommunity from './TeamCommunity';
import TeamFounders from './TeamFounders';
import TeamIntro from './TeamIntro';
import TeamJobs from './TeamJobs';
import TeamMembers from './TeamMembers';
import TeamNetwork from './TeamNetwork';
import TeamStudio from './TeamStudio';
import TeamWeAre from './TeamWeAre';

function documentTop(element: HTMLElement) {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

export default function Team() {
  const { locale } = useAppLocale();
  const tCookie = useTranslations('cookie');
  const teamData = useMemo(() => getLocalizedTeamData(locale), [locale]);
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursorDirRef = useRef<'prev' | 'next' | null>(null);
  const cursorPos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const openedScroll = useRef(0);
  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [cursorDir, setCursorDir] = useState<'prev' | 'next' | null>(null);

  const onCursorDirection = useCallback((direction: 'prev' | 'next' | null) => {
    cursorDirRef.current = direction;
    setCursorDir(direction);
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

    let circlesMetric: { rings: HTMLElement[]; triggerTop: number; triggerBottom: number } | null = null;

    const measureCircles = () => {
      const container = element.querySelector<HTMLElement>('[data-team-circles="true"]');
      if (!container) {
        circlesMetric = null;
        return;
      }
      const rings = [...container.querySelectorAll<HTMLElement>('[data-ring-index]')];
      const offsetTop = documentTop(container);
      const triggerTop = offsetTop - innerHeight;
      const triggerBottom = triggerTop + innerHeight + container.offsetHeight;
      circlesMetric = { rings, triggerTop, triggerBottom };
    };

    const onScroll = () => {
      const scroll = touch ? scrollY : instance.animatedScroll;
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && Math.abs(scrollY - openedScroll.current) > innerHeight / 2) {
        setMenuOpen(false);
      }

      if (!touch && !reduced.matches) {
        if (circlesMetric && scroll >= circlesMetric.triggerTop && scroll < circlesMetric.triggerBottom) {
          const delta = scroll - circlesMetric.triggerTop;
          const speeds = [0.2, -0.15, 0.1];
          circlesMetric.rings.forEach((ring, index) => {
            const rad = (speeds[index] * delta) / 360;
            ring.style.transform = `rotate(${Math.round(rad * 10000) / 10000}rad) translateZ(0)`;
          });
        }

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
      if (!cursorDirRef.current) {
        cursorPos.current.x = event.clientX;
        cursorPos.current.y = event.clientY;
      }
    };

    const resize = () => {
      if (!touch || width !== innerWidth) height = innerHeight;
      width = innerWidth;
      element.style.setProperty('--stage-height', `${height}px`);
      instance.resize();
      measureCircles();
      onScroll();
    };

    const motionChange = () => {
      instance.options.smoothWheel = !reduced.matches;
      if (reduced.matches) {
        element.querySelectorAll<HTMLElement>('.footer-inner, [data-ring-index]').forEach(node => {
          node.style.removeProperty('transform');
        });
      }
      onScroll();
    };

    const bodyObserver = new ResizeObserver(() => {
      instance.resize();
      measureCircles();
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
      measureCircles();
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
    ...teamData.hero.gradient,
    colorOffset: [teamData.hero.gradient.colorOffset[0], teamData.hero.gradient.colorOffset[1]],
    transformPosition: [teamData.hero.gradient.transformPosition[0], teamData.hero.gradient.transformPosition[1]],
  };

  return (
    <div ref={root} className="site team-page">
      <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <TeamIntro
          lineOne={teamData.hero.lineOne}
          lineTwo={teamData.hero.lineTwo}
          lineThree={teamData.hero.lineThree}
          baseline={teamData.hero.baseline}
          introText={teamData.hero.introText}
          gradient={gradientOptions}
          onScroll={() => scrollTo(innerHeight, 0.6)}
        />
        <TeamMembers title={teamData.membersTitle} members={teamData.members} />
        <TeamWeAre
          lines={teamData.weAre.lines}
          mobileImage={teamData.weAre.mobileImage}
          baseline={teamData.weAre.baseline}
          paragraphs={teamData.weAre.paragraphs}
        />
        <TeamFounders
          id="team-tokyo-founders"
          date={teamData.tokyoFounders.date}
          title={teamData.tokyoFounders.title}
          names={teamData.tokyoFounders.names}
          paragraphs={teamData.tokyoFounders.paragraphs}
          image={teamData.tokyoFounders.image}
          variant="tokyo"
        />
        <TeamFounders
          id="team-london-founders"
          date={teamData.londonFounders.date}
          title={teamData.londonFounders.title}
          names={teamData.londonFounders.names}
          paragraphs={teamData.londonFounders.paragraphs}
          image={teamData.londonFounders.image}
          variant="london"
        />
        <TeamNetwork
          rings={teamData.network.rings}
          logo={teamData.network.logo}
          places={teamData.network.places}
        />
        <TeamCommunity
          title={teamData.community.title}
          paragraphs={teamData.community.paragraphs}
          list={teamData.community.list}
          image={teamData.community.image}
        />
        <TeamStudio
          title={teamData.studio.title}
          gallery={teamData.studio.gallery}
          onCursorDirection={onCursorDirection}
        />
        <TeamJobs
          title={teamData.jobs.title}
          careers={teamData.jobs.careers}
          freelance={teamData.jobs.freelance}
        />
      </main>
      <Footer onTop={() => scrollTo(0, 1.2)} />
      <div
        ref={cursorRef}
        className={`project-cursor team-cursor${cursorDir ? ` is-active is-${cursorDir}` : ''}`}
        aria-hidden="true"
      >
        <div className="project-cursor-circle">
          <Image
            src="/images/cursor-arrow.svg"
            width={16.6}
            height={51.7}
            alt=""
            unoptimized
            loading="eager"
            className="team-cursor-arrow"
          />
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
