'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { navigation } from '../lib/projects';
import LanguageSwitcher from './LanguageSwitcher';

const NAV_KEYS: Record<string, string> = {
  '/': 'home',
  '/work': 'work',
  '/services': 'services',
  '/team': 'team',
  '/contact': 'contact',
  '/press': 'press',
};

const ROUTE_PREVIEWS: Record<string, string> = {
  '/': '/work/ghost-messaging-app-brand-identity-reveal.jpg',
  '/work': '/work/tacos-padre-canned-cocktails-reveal.jpg',
  '/services': '/services/yonex-showcase.jpg',
  '/team': '/team/studio-01.jpg',
  '/contact': '/team/london-founders.jpg',
  '/press': '/images/barbour-wallace-gromit.jpg',
};

const CLOCK_LOCALES: Record<string, string> = {
  en: 'en-US',
  ar: 'ar-EG',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

const DRAWER_SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/monopo.london/' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/monopo-london/' },
  { label: 'X', href: 'https://twitter.com/monopolondon' },
];

function useStudioTimes() {
  const locale = useLocale();
  const [times, setTimes] = useState(['—', '—', '—']);
  useEffect(() => {
    const clockLocale = CLOCK_LOCALES[locale] ?? 'en-US';
    const hour12 = locale === 'en' || locale === 'ar';
    const update = () =>
      setTimes(
        ['Europe/London', 'Asia/Tokyo', 'America/New_York'].map(timeZone =>
          new Date().toLocaleTimeString(clockLocale, { timeZone, hour: '2-digit', minute: '2-digit', hour12 }),
        ),
      );
    queueMicrotask(update);
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [locale]);
  return times;
}

function Clocks() {
  const t = useTranslations('nav');
  const times = useStudioTimes();
  const cityLabels = [t('cities.london'), t('cities.tokyo'), t('cities.newYork')];
  return (
    <ul className="clock-list micro">
      {times.map((time, index) => (
        <li key={index}>
          <Link
            className={`nav-link${index === 0 ? ' is-current' : ''}`}
            href={['/', 'https://monopo.co.jp/', 'https://monopo.nyc/'][index]}
            aria-label={`${cityLabels[index]}: ${time}`}
          >
            {time}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Fuzzpro-style full-viewport dark reveal sidebar drawer placed behind `.site-stage`.
 * Hovering numbered links (01-06) dims siblings and crossfades full-bleed route previews.
 */
export function FuzzSidebarDrawer({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const tFooter = useTranslations('footer');
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const activePreviewHref = hoveredHref ?? pathname;

  return (
    <aside
      id="fuzz-sidebar"
      className={`fuzz-drawer${open ? ' is-open' : ''}`}
      role="dialog"
      aria-label={t('navMenuAria')}
      aria-modal={open}
      inert={!open}
    >
      <div className="fuzz-drawer-bg" aria-hidden="true">
        {navigation.map(item => {
          const src = ROUTE_PREVIEWS[item.href] ?? ROUTE_PREVIEWS['/'];
          const isShown = activePreviewHref === item.href || (!ROUTE_PREVIEWS[activePreviewHref] && item.href === '/');
          return (
            <div key={item.href} className={`fuzz-drawer-bg-layer${isShown ? ' is-active' : ''}`}>
              <Image src={src} alt="" fill sizes="100vw" className="fuzz-drawer-bg-img" priority={item.href === '/'} />
            </div>
          );
        })}
        <div className="fuzz-drawer-scrim-base" />
        <div className="fuzz-drawer-scrim-bottom" />
        <div className="fuzz-drawer-scrim-side" />
      </div>

      <div className="fuzz-drawer-inner container">
        <div className="fuzz-drawer-top">
          <button type="button" className="fuzz-close-pill micro" onClick={close} aria-label={t('closeMenu')}>
            <span className="fuzz-close-x" aria-hidden="true">
              <i />
              <i />
            </span>
            <span>{t('closeMenu')}</span>
          </button>
        </div>

        <div className="fuzz-drawer-body">
          <div className="fuzz-drawer-eyebrow micro">
            <span className="fuzz-accent-dot" aria-hidden="true" />
            <span>monopo london</span>
          </div>

          <nav
            className={`fuzz-drawer-nav${hoveredHref ? ' has-hover' : ''}`}
            aria-label={t('mainNavAria')}
            onMouseLeave={() => setHoveredHref(null)}
          >
            <ul>
              {navigation.map((item, idx) => {
                const isCurrent = item.href === pathname;
                const isHovered = hoveredHref === item.href;
                const num = String(idx + 1).padStart(2, '0');
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`fuzz-drawer-link${isCurrent ? ' is-current' : ''}${isHovered ? ' is-hovered' : ''}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      onMouseEnter={() => setHoveredHref(item.href)}
                      onFocus={() => setHoveredHref(item.href)}
                      onBlur={() => setHoveredHref(null)}
                      onClick={close}
                    >
                      <span className="fuzz-drawer-num micro">{num}</span>
                      <span className="fuzz-drawer-label">{t(NAV_KEYS[item.href] ?? 'home')}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="fuzz-drawer-foot">
          <div className="fuzz-drawer-meta-col">
            <span className="fuzz-drawer-meta-label micro">{t('contact')}</span>
            <a className="fuzz-drawer-meta-link" href="mailto:contact@monopo.london">
              contact@monopo.london
            </a>
          </div>
          <div className="fuzz-drawer-meta-col">
            <span className="fuzz-drawer-meta-label micro">{tFooter('followUs')}</span>
            <ul className="fuzz-drawer-socials">
              {DRAWER_SOCIALS.map(social => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="noopener noreferrer">
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="fuzz-drawer-meta-col fuzz-drawer-lang">
            <span className="fuzz-drawer-meta-label micro">{t('languageSwitcher')}</span>
            <LanguageSwitcher onSelect={close} />
          </div>
        </div>
      </div>
    </aside>
  );
}

/**
 * Fuzzpro-style hero top bar (centered logo + right Contact pill & languages).
 */
export function FuzzHeroHeader() {
  const t = useTranslations('nav');

  return (
    <header className="site-header is-fuzz-header">
      <div className="header-content header-content--fuzz container">
        <div className="fuzz-header-bar">
          <div className="fuzz-header-spacer" aria-hidden="true" />
          <div className="fuzz-header-brand">
            <Link href="/" aria-label={t('homeAria')}>
              <Image src="/images/monopo-logo.svg" width={158} height={27.81} alt="monopo london" unoptimized preload />
            </Link>
          </div>
          <div className="fuzz-header-right">
            <LanguageSwitcher />
            <Link href="/contact" className="fuzz-talk-pill micro">
              <span>{t('contact')}</span>
              <span className="fuzz-talk-arrow" aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * Fixed top-left `= MENU` trigger that stays pinned across all sections and
 * morphs into Fuzzpro's floating 44x44 circular pill once scrolled past the hero.
 */
export function FuzzMenuTrigger({
  open,
  scrolled,
  toggle,
}: {
  open: boolean;
  scrolled: boolean;
  toggle: () => void;
}) {
  const t = useTranslations('nav');

  return (
    <button
      type="button"
      className={`fuzz-menu-trigger micro${scrolled ? ' is-scrolled' : ''}${open ? ' is-hidden' : ''}`}
      onClick={toggle}
      aria-label={open ? t('closeMenu') : t('openMenu')}
      aria-expanded={open}
      aria-controls="fuzz-sidebar"
      tabIndex={open ? -1 : 0}
    >
      <span className="fuzz-menu-icon" aria-hidden="true">
        <i />
        <i />
      </span>
      <span className="fuzz-menu-text">
        <span>{t('menu')}</span>
        <span aria-hidden="true">{t('menu')}</span>
      </span>
    </button>
  );
}

function Content({
  overlay = false,
  compact = false,
  expanded = false,
  backHref,
  onNavigate,
  toggle,
}: {
  overlay?: boolean;
  compact?: boolean;
  expanded?: boolean;
  backHref?: string;
  onNavigate?: () => void;
  toggle?: () => void;
}) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations('nav');
  const isRtl = locale === 'ar';
  return (
    <div className={`header-content container${overlay ? ' is-overlay' : ''}`}>
      <div className="row">
        <div className="col col-6 header-logo">
          <Link href="/" aria-label={t('homeAria')} onClick={onNavigate}>
            <Image src="/images/monopo-logo.svg" width={158} height={27.81} alt="monopo london" unoptimized preload />
          </Link>
        </div>
        <div className="col col-16 header-inner" inert={compact && !expanded}>
          <div className="header-grid">
            <nav className="header-nav" aria-label={overlay ? t('expandedNavAria') : t('mainNavAria')}>
              {[navigation.slice(0, 3), navigation.slice(3)].map((group, index) => (
                <ul className="nav-list micro" key={index}>
                  {group.map(item => (
                    <li key={item.href}>
                      <Link
                        className={`nav-link${item.href === pathname ? ' is-current' : ''}`}
                        aria-current={item.href === pathname ? 'page' : undefined}
                        href={item.href}
                        onClick={onNavigate}
                      >
                        {t(NAV_KEYS[item.href] ?? 'home')}
                      </Link>
                    </li>
                  ))}
                </ul>
              ))}
            </nav>
            <div className="header-clocks">
              <Image className="mobile-clock-mark" src="/images/footer-circles.svg" width={36} height={18} alt="" unoptimized loading="eager" />
              <div className="header-clocks-group">
                <Clocks />
                <LanguageSwitcher onSelect={overlay ? onNavigate : undefined} />
              </div>
            </div>
          </div>
        </div>
        {compact && (
          <div className="col col-2 work-header-control">
            <button
              className="work-header-toggle micro"
              onClick={toggle}
              aria-label={expanded ? t('closeHeaderMenu') : t('openHeaderMenu')}
              aria-expanded={expanded}
            >
              <span>{t('menu')}</span>
              <span className="menu-bars">
                <i />
                <i />
                <i />
              </span>
            </button>
          </div>
        )}
      </div>
      {!overlay && backHref && (
        <Link href={backHref} className="header-back tertiary-link small" inert={expanded}>
          <span className="tertiary-link-icon header-back-arrow">{isRtl ? '→' : '←'}</span>
          <span className="tertiary-link-label">{t('backToWork')}</span>
        </Link>
      )}
    </div>
  );
}

export default function Navigation({
  open,
  visible,
  toggle,
  close,
  compact = false,
  backHref,
}: {
  open: boolean;
  visible: boolean;
  toggle: () => void;
  close: () => void;
  compact?: boolean;
  backHref?: string;
}) {
  const t = useTranslations('nav');
  const inlineOpen = compact && open && !visible;
  const overlayOpen = open && !inlineOpen;
  return (
    <>
      <header className={`site-header${compact ? ' is-compact' : ''}${inlineOpen ? ' is-expanded' : ''}`}>
        <Content compact={compact} expanded={inlineOpen} backHref={backHref} toggle={toggle} onNavigate={close} />
      </header>
      <div className={`navigation${visible ? ' is-visible' : ''}${overlayOpen ? ' is-open' : ''}`}>
        <button className="menu-backdrop" aria-label={t('closeNavigation')} onClick={close} tabIndex={-1} />
        <div
          className="menu-panel"
          id="site-navigation"
          role="dialog"
          aria-label={t('navMenuAria')}
          aria-modal={overlayOpen}
          inert={!overlayOpen}
        >
          <Content overlay onNavigate={close} />
        </div>
        <button
          className="menu-button"
          aria-label={overlayOpen ? t('closeMenu') : t('openMenu')}
          aria-expanded={overlayOpen}
          aria-controls="site-navigation"
          onClick={toggle}
        >
          <span className="menu-bars">
            <i />
            <i />
            <i />
          </span>
        </button>
      </div>
    </>
  );
}
