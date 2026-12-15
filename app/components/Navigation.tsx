'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { navigation, projects } from '../lib/projects';
import GlowingLogo from './GlowingLogo';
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

  const isContactPage = pathname === '/contact';
  const primaryCtaHref = isContactPage ? '/work' : '/contact';
  const primaryCtaLabel = isContactPage ? tNav('work') : tNav('contact');

  const cityCodes = ['LDN', 'TYO', 'NYC'];
  const cityNames = [tNav('cities.london'), tNav('cities.tokyo'), tNav('cities.newYork')];
  const cityHrefs = ['/', 'https://monopo.co.jp/', 'https://monopo.nyc/'];

  return (
    <header className={`site-header nubo-header${open ? ' is-open' : ''}`}>
      {/* Backdrop when the right Nubo pill expands */}
      <button
        type="button"
        className={`nubo-backdrop menu-backdrop${open ? ' is-open' : ''}`}
        aria-label={tNav('closeNavigation')}
        onClick={close}
        tabIndex={-1}
      />

      {/* LEFT SIDE: Logical UX Utility Pill (Back / Live Studio Time + Language Switcher + Primary CTA) */}
      <div className="nubo-dock-left" aria-label={tNav('mainNavAria')}>
        {backHref ? (
          <Link href={backHref} className="nubo-left-back">
            <span className="nubo-left-back-arrow" aria-hidden="true">
              {isRtl ? '→' : '←'}
            </span>
            <span className="nubo-left-back-label">{tNav('backToWork')}</span>
          </Link>
        ) : (
          <div
            className="nubo-studio-status"
            title={`${cityNames[0]}: ${times[0]} · ${cityNames[1]}: ${times[1]} · ${cityNames[2]}: ${times[2]}`}
          >
            <span className="nubo-live-dot" aria-hidden="true" />
            <span className="nubo-studio-city">{cityCodes[0]}</span>
            <span className="nubo-studio-time">{times[0]}</span>
          </div>
        )}

        <span className="nubo-left-divider" aria-hidden="true" />

        <div className="nubo-left-lang">
          <LanguageSwitcher />
        </div>

        <Link href={primaryCtaHref} className="nubo-left-cta" onClick={open ? close : undefined}>
          <span>{primaryCtaLabel}</span>
          <span className="nubo-left-cta-arrow" aria-hidden="true">
            {isRtl ? '↖' : '↗'}
          </span>
        </Link>
      </div>

      {/* RIGHT SIDE: Nubo-style Floating Expandable Pill Header with Continuous Glowing Logo */}
      <div className={`nubo-dock-right${open ? ' is-open' : ''}`}>
        <div
          className={`nubo-shell${open ? ' is-open' : ''}`}
          id="site-navigation"
          role={open ? 'dialog' : undefined}
          aria-label={open ? tNav('navMenuAria') : undefined}
          aria-modal={open ? true : undefined}
        >
          {/* Top Bar (always visible in both closed pill & expanded card) */}
          <div className="nubo-topbar">
            <Link
              href="/"
              className="nubo-logo-link"
              aria-label={tNav('homeAria')}
              onClick={open ? close : undefined}
            >
              <GlowingLogo width={open ? 168 : 134} height={open ? 30 : 24} />
            </Link>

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

          {/* Expandable Menu Body (Nubo card architecture) */}
          <div
            id="site-navigation-content"
            className="nubo-expanded menu-panel header-inner"
            inert={!open}
          >
            <div className="nubo-expanded-grid">
              <nav className="nubo-nav-col" aria-label={tNav('expandedNavAria')}>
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
                          <span className="nubo-roll-mask">
                            <span className="nubo-roll-track">
                              <span className="nubo-roll-text">{label}</span>
                              <span className="nubo-roll-text" aria-hidden="true">
                                {label}
                              </span>
                            </span>
                          </span>
                          {isCurrent && <span className="nubo-current-dot" aria-hidden="true" />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <Link
                href={`/work/${FEATURED_PROJECT.slug}`}
                className="nubo-featured-card"
                onClick={close}
              >
                <div className="nubo-featured-media">
                  <Image
                    src={FEATURED_PROJECT.image}
                    alt={tShowcase('projects.yonex-ezone-espresso-brown.title')}
                    fill
                    sizes="(max-width: 767px) 90vw, 300px"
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

            <div className="nubo-expanded-footer">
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
    </header>
  );
}
