'use client';

import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { navigation, projects } from '../lib/projects';
import LanguageSwitcher from './LanguageSwitcher';

const NAV_KEYS: Record<string, string> = {
  '/': 'home',
  '/work': 'work',
  '/services': 'services',
  '/team': 'team',
  '/contact': 'contact',
  '/press': 'press',
};

const CLOCK_LOCALES: Record<string, string> = {
  en: 'en-US',
  ar: 'ar-EG',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

const FEATURED_PROJECT = projects[0];

function useStudioClocks() {
  const locale = useLocale();
  const [times, setTimes] = useState(['—', '—', '—']);

  useEffect(() => {
    const clockLocale = CLOCK_LOCALES[locale] ?? 'en-US';
    const hour12 = locale === 'en' || locale === 'ar';
    const update = () =>
      setTimes(
        ['Europe/London', 'Asia/Tokyo', 'America/New_York'].map(timeZone =>
          new Date().toLocaleTimeString(clockLocale, {
            timeZone,
            hour: '2-digit',
            minute: '2-digit',
            hour12,
          }),
        ),
      );
    queueMicrotask(update);
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [locale]);

  return times;
}

/**
 * Replicates Nubo's `.fp-rollbtn` per-character vertical slot-roll hover animation.
 * For Arabic (cursive connected script), rolls the full label smoothly so ligatures stay intact.
 */
function RollLabel({ text, isRtl }: { text: string; isRtl: boolean }) {
  if (isRtl) {
    return (
      <span className="nubo-roll-mask">
        <span className="nubo-roll-track">
          <span className="nubo-roll-text">{text}</span>
          <span className="nubo-roll-text" aria-hidden="true">
            {text}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className="nubo-roll-chars" aria-label={text}>
      {Array.from(text).map((char, index) => (
        <span className="nubo-roll-char-mask" key={`${char}-${index}`} aria-hidden="true">
          <span
            className="nubo-roll-char-track"
            style={{ transitionDelay: `${index * 16}ms` }}
          >
            <span className="nubo-roll-char">{char === ' ' ? '\u00A0' : char}</span>
            <span className="nubo-roll-char">{char === ' ' ? '\u00A0' : char}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

export default function Navigation({
  open,
  visible: _visible,
  toggle,
  close,
  compact: _compact = false,
  backHref,
}: {
  open: boolean;
  visible: boolean;
  toggle: () => void;
  close: () => void;
  compact?: boolean;
  backHref?: string;
}) {
  void _visible;
  void _compact;
  const pathname = usePathname();
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const tNav = useTranslations('nav');
  const tHero = useTranslations('hero');
  const tShowcase = useTranslations('showcase');
  const times = useStudioClocks();

  const shellRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const logoImgRef = useRef<HTMLImageElement>(null);
  const toggleWrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const linksColRef = useRef<HTMLElement>(null);
  const mediaCardRef = useRef<HTMLAnchorElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);

  const isContactPage = pathname === '/contact';
  const primaryCtaHref = isContactPage ? '/work' : '/contact';
  const primaryCtaLabel = isContactPage ? tNav('work') : tNav('contact');

  const cityCodes = ['LDN', 'TYO', 'NYC'];
  const cityNames = [tNav('cities.london'), tNav('cities.tokyo'), tNav('cities.newYork')];
  const cityHrefs = ['/', 'https://monopo.co.jp/', 'https://monopo.nyc/'];

  // Close when clicking outside the Nubo pill (no dark backdrop, matching nubo.framer.website)
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (shellRef.current && !shellRef.current.contains(event.target as Node)) {
        close();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, close]);

  // Nubo Framer-Motion-matched spring morphing (width/height overshoot + absolute logo/toggle interpolation + inner FLIP reveal)
  useLayoutEffect(() => {
    const shell = shellRef.current;
    const logoWrap = logoWrapRef.current;
    const logoImg = logoImgRef.current;
    const toggleWrap = toggleWrapRef.current;
    const content = contentRef.current;
    if (!shell || !logoWrap || !logoImg || !toggleWrap || !content) return;

    const isMobile = window.innerWidth <= 767;
    const gutter = Math.max(16, window.innerWidth * 0.039);
    const closedWidth = isMobile ? 192 : 224;
    const closedHeight = isMobile ? 48 : 52;
    const openWidth = isMobile
      ? Math.min(374, window.innerWidth - gutter * 2)
      : Math.min(720, window.innerWidth - gutter * 2);
    const openHeight = isMobile ? Math.min(620, window.innerHeight - 40) : 468;

    const closedLogoTop = isMobile ? 14 : 14;
    const closedLogoLeft = isMobile ? 18 : 24;
    const closedLogoH = isMobile ? 20 : 24;
    const openLogoTop = isMobile ? 22 : 26;
    const openLogoLeft = isMobile ? 24 : 32;
    const openLogoH = isMobile ? 26 : 34;

    const closedToggleTop = isMobile ? 12 : 14;
    const closedToggleRight = isMobile ? 18 : 24;
    const openToggleTop = isMobile ? 24 : 34;
    const openToggleRight = isMobile ? 24 : 32;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!mountedRef.current) {
      mountedRef.current = true;
      gsap.set(shell, { width: closedWidth, height: closedHeight });
      gsap.set(logoWrap, { top: closedLogoTop, left: closedLogoLeft });
      gsap.set(logoImg, { height: closedLogoH });
      gsap.set(toggleWrap, { top: closedToggleTop, right: closedToggleRight });
      gsap.set(content, { autoAlpha: 0, scale: 0.94 });
      return;
    }

    gsap.killTweensOf([
      shell,
      logoWrap,
      logoImg,
      toggleWrap,
      content,
      linksColRef.current,
      mediaCardRef.current,
      footerRef.current,
    ]);

    const dur = reducedMotion ? 0 : open ? 0.82 : 0.62;
    // Matches Nubo's observed underdamped spring overshoot (~1px overshoot settling cleanly)
    const springEase = open ? 'back.out(1.08)' : 'power3.inOut';

    if (open) {
      gsap.to(shell, {
        width: openWidth,
        height: openHeight,
        duration: dur,
        ease: springEase,
        overwrite: true,
      });
      gsap.to(logoWrap, {
        top: openLogoTop,
        left: openLogoLeft,
        duration: dur,
        ease: springEase,
        overwrite: true,
      });
      gsap.to(logoImg, {
        height: openLogoH,
        duration: dur,
        ease: springEase,
        overwrite: true,
      });
      gsap.to(toggleWrap, {
        top: openToggleTop,
        right: openToggleRight,
        duration: dur,
        ease: springEase,
        overwrite: true,
      });
      gsap.fromTo(
        content,
        { autoAlpha: 0, scale: 0.96 },
        {
          autoAlpha: 1,
          scale: 1,
          duration: reducedMotion ? 0 : 0.45,
          delay: reducedMotion ? 0 : 0.14,
          ease: 'power2.out',
          overwrite: true,
        },
      );
      if (linksColRef.current) {
        gsap.fromTo(
          linksColRef.current.querySelectorAll('li'),
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: reducedMotion ? 0 : 0.42,
            stagger: reducedMotion ? 0 : 0.032,
            delay: reducedMotion ? 0 : 0.16,
            ease: 'power3.out',
            overwrite: true,
          },
        );
      }
      if (mediaCardRef.current) {
        gsap.fromTo(
          mediaCardRef.current,
          { opacity: 0, scale: 0.95, y: 8 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: reducedMotion ? 0 : 0.5,
            delay: reducedMotion ? 0 : 0.2,
            ease: 'power3.out',
            overwrite: true,
          },
        );
      }
      if (footerRef.current) {
        gsap.fromTo(
          footerRef.current,
          { opacity: 0, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: reducedMotion ? 0 : 0.42,
            delay: reducedMotion ? 0 : 0.24,
            ease: 'power2.out',
            overwrite: true,
          },
        );
      }
    } else {
      gsap.to(content, {
        autoAlpha: 0,
        scale: 0.92,
        duration: reducedMotion ? 0 : 0.22,
        ease: 'power2.in',
        overwrite: true,
      });
      gsap.to(shell, {
        width: closedWidth,
        height: closedHeight,
        duration: dur,
        delay: reducedMotion ? 0 : 0.06,
        ease: springEase,
        overwrite: true,
      });
      gsap.to(logoWrap, {
        top: closedLogoTop,
        left: closedLogoLeft,
        duration: dur,
        delay: reducedMotion ? 0 : 0.06,
        ease: springEase,
        overwrite: true,
      });
      gsap.to(logoImg, {
        height: closedLogoH,
        duration: dur,
        delay: reducedMotion ? 0 : 0.06,
        ease: springEase,
        overwrite: true,
      });
      gsap.to(toggleWrap, {
        top: closedToggleTop,
        right: closedToggleRight,
        duration: dur,
        delay: reducedMotion ? 0 : 0.06,
        ease: springEase,
        overwrite: true,
      });
    }
  }, [open]);

  // Keep dimensions responsive on window resize
  useEffect(() => {
    const onResize = () => {
      const shell = shellRef.current;
      const logoWrap = logoWrapRef.current;
      const logoImg = logoImgRef.current;
      const toggleWrap = toggleWrapRef.current;
      if (!shell || !logoWrap || !logoImg || !toggleWrap) return;

      const isMobile = window.innerWidth <= 767;
      const gutter = Math.max(16, window.innerWidth * 0.039);

      if (open) {
        gsap.set(shell, {
          width: isMobile
            ? Math.min(374, window.innerWidth - gutter * 2)
            : Math.min(720, window.innerWidth - gutter * 2),
          height: isMobile ? Math.min(620, window.innerHeight - 40) : 468,
        });
        gsap.set(logoWrap, { top: isMobile ? 22 : 26, left: isMobile ? 24 : 32 });
        gsap.set(logoImg, { height: isMobile ? 26 : 34 });
        gsap.set(toggleWrap, { top: isMobile ? 24 : 34, right: isMobile ? 24 : 32 });
      } else {
        gsap.set(shell, { width: isMobile ? 192 : 224, height: isMobile ? 48 : 52 });
        gsap.set(logoWrap, { top: 14, left: isMobile ? 18 : 24 });
        gsap.set(logoImg, { height: isMobile ? 20 : 24 });
        gsap.set(toggleWrap, { top: isMobile ? 12 : 14, right: isMobile ? 18 : 24 });
      }
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  return (
    <header className={`site-header nubo-header${open ? ' is-open' : ''}`}>
      {/* LEFT SIDE: Nubo-style Floating Expandable Pill (opens downward & rightward just like nubo.framer.website) */}
      <div className={`nubo-dock-pill${open ? ' is-open' : ''}`}>
        <div
          ref={shellRef}
          className={`nubo-shell${open ? ' is-open' : ''}`}
          id="site-navigation"
          role={open ? 'dialog' : undefined}
          aria-label={open ? tNav('navMenuAria') : undefined}
          aria-modal={open ? true : undefined}
        >
          {/* Absolute-positioned Logo (interpolates top/left/height synchronously with shell spring) */}
          <div ref={logoWrapRef} className="nubo-logo-wrap">
            <Link
              href="/"
              className="nubo-logo-link"
              aria-label={tNav('homeAria')}
              onClick={open ? close : undefined}
            >
              <Image
                ref={logoImgRef}
                src="/images/monopo-logo.svg"
                width={158}
                height={28}
                alt="monopo london"
                className="nubo-plain-logo"
                unoptimized
                preload
              />
            </Link>
          </div>

          {/* Absolute-positioned 3-line Toggle (interpolates top/right synchronously with shell spring) */}
          <div ref={toggleWrapRef} className="nubo-toggle-wrap">
            <button
              type="button"
              className={`nubo-toggle menu-button work-header-toggle${open ? ' is-open' : ''}`}
              aria-label={open ? tNav('closeMenu') : tNav('openMenu')}
              aria-expanded={open}
              aria-controls="site-navigation-content"
              onClick={toggle}
            >
              <span className="nubo-toggle-lines" aria-hidden="true">
                <i className="nubo-line nubo-line-1" />
                <i className="nubo-line nubo-line-2" />
                <i className="nubo-line nubo-line-3" />
              </span>
            </button>
          </div>

          {/* Nubo Open Menu Content (padding: 90px 32px 32px, links left, 320x190 media card right, #222 bordered footer) */}
          <div
            ref={contentRef}
            id="site-navigation-content"
            className="nubo-expanded menu-panel header-inner"
            inert={!open}
          >
            <div className="nubo-expanded-body">
              <nav
                ref={linksColRef}
                className="nubo-nav-col"
                aria-label={tNav('expandedNavAria')}
              >
                <ul className="nubo-nav-list">
                  {navigation.map(item => {
                    const isCurrent = item.href === pathname;
                    const label = tNav(NAV_KEYS[item.href] ?? 'home');
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`nubo-roll-link${isCurrent ? ' is-current' : ''}`}
                          aria-current={isCurrent ? 'page' : undefined}
                          onClick={close}
                        >
                          <RollLabel text={label} isRtl={isRtl} />
                          {isCurrent && <span className="nubo-current-dot" aria-hidden="true" />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <Link
                ref={mediaCardRef}
                href={`/work/${FEATURED_PROJECT.slug}`}
                className="nubo-featured-card"
                onClick={close}
              >
                <div className="nubo-featured-media">
                  <Image
                    src={FEATURED_PROJECT.image}
                    alt={tShowcase('projects.yonex-ezone-espresso-brown.title')}
                    fill
                    sizes="(max-width: 767px) 90vw, 320px"
                    className="nubo-featured-img"
                  />
                  <div className="nubo-featured-scrim" aria-hidden="true" />
                </div>
                <div className="nubo-featured-meta">
                  <span className="nubo-featured-eyebrow">{tShowcase('recentWork')}</span>
                  <span className="nubo-featured-title">
                    {tShowcase('projects.yonex-ezone-espresso-brown.title')}
                  </span>
                  <span className="nubo-featured-link">
                    <span>{tShowcase('discoverAll')}</span>
                    <span aria-hidden="true">{isRtl ? '←' : '→'}</span>
                  </span>
                </div>
              </Link>
            </div>

            <div ref={footerRef} className="nubo-expanded-footer">
              <p className="nubo-tagline">
                <strong>{tHero('manifesto1Strong')}</strong>
                <span className="nubo-tagline-sep" aria-hidden="true">
                  ·
                </span>
                <span>{tHero('manifesto1Span')}</span>
              </p>

              <div className="nubo-footer-right">
                <ul className="nubo-clocks-inline">
                  {times.map((time, index) => (
                    <li key={cityCodes[index]}>
                      <Link
                        href={cityHrefs[index]}
                        className={`nubo-clock-chip${index === 0 ? ' is-current' : ''}`}
                        aria-label={`${cityNames[index]}: ${time}`}
                        onClick={index === 0 ? close : undefined}
                        target={index > 0 ? '_blank' : undefined}
                        rel={index > 0 ? 'noopener noreferrer' : undefined}
                      >
                        {index === 0 && <span className="nubo-live-dot" aria-hidden="true" />}
                        <span className="nubo-clock-code">{cityCodes[index]}</span>
                        <span className="nubo-clock-val">{time}</span>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="nubo-mobile-lang">
                  <LanguageSwitcher onSelect={close} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Transparent Minimal Bar (No background, Language Switcher + Site Pill Button) */}
      <div className="nubo-dock-actions" aria-label={tNav('mainNavAria')}>
        {backHref && (
          <Link href={backHref} className="nubo-left-back tertiary-link small">
            <span className="tertiary-link-icon header-back-arrow" aria-hidden="true">
              {isRtl ? '→' : '←'}
            </span>
            <span className="tertiary-link-label">{tNav('backToWork')}</span>
          </Link>
        )}

        <div className="nubo-left-lang">
          <LanguageSwitcher />
        </div>

        <Link
          href={primaryCtaHref}
          className="pill nubo-site-cta"
          onClick={open ? close : undefined}
        >
          <span>{primaryCtaLabel}</span>
          <span className="nubo-site-cta-arrow" aria-hidden="true">
            {isRtl ? '←' : '→'}
          </span>
        </Link>
      </div>
    </header>
  );
}
