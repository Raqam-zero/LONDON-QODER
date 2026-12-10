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

const CLOCK_LOCALES: Record<string, string> = {
  en: 'en-US',
  ar: 'ar-EG',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

function Clocks() {
  const locale = useLocale();
  const t = useTranslations('nav');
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
            <div className="work-header-actions">
              {!expanded && <LanguageSwitcher />}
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
