'use client';

import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef } from 'react';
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

/** Exact Structa 6-dot (3x2) grid icon */
function SixDotsIcon() {
  return (
    <svg
      className="structa-dots-svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="6.5" cy="9" r="1.65" />
      <circle cx="12" cy="9" r="1.65" />
      <circle cx="17.5" cy="9" r="1.65" />
      <circle cx="6.5" cy="15" r="1.65" />
      <circle cx="12" cy="15" r="1.65" />
      <circle cx="17.5" cy="15" r="1.65" />
    </svg>
  );
}

/** Exact Structa mobile close X icon */
function CloseXIcon() {
  return (
    <svg
      className="structa-close-svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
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

  const pillRef = useRef<HTMLDivElement>(null);
  const logoSlotRef = useRef<HTMLDivElement>(null);
  const iconSlotRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);

  const isContactPage = pathname === '/contact';
  const primaryCtaHref = isContactPage ? '/work' : '/contact';
  const primaryCtaLabel = isContactPage ? tNav('work') : tNav('contact');

  // Close when clicking outside the Structa pill
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (pillRef.current && !pillRef.current.contains(event.target as Node)) {
        close();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, close]);

  // Exact Structa Framer-Motion-matched horizontal (desktop) & vertical (mobile) capsule morphing
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const logoSlot = logoSlotRef.current;
    const iconSlot = iconSlotRef.current;
    const items = itemsRef.current;
    if (!pill || !logoSlot || !iconSlot || !items) return;

    const isMobile = window.innerWidth <= 809;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reducedMotion ? 0 : 0.48;

    const measureOpenSize = () => {
      if (isMobile) {
        return {
          width: Math.min(200, window.innerWidth - 40),
          height: 268,
        };
      }
      // Measure natural width of the nav link row + flanking 30px Structa spacers
      const links = Array.from(items.querySelectorAll<HTMLElement>('.structa-link'));
      const totalLinksWidth = links.reduce((sum, el) => sum + el.offsetWidth, 0);
      const gapsWidth = Math.max(0, links.length - 1) * 30;
      const measured = Math.ceil(totalLinksWidth + gapsWidth + 64);
      return {
        width: Math.min(Math.max(320, measured), window.innerWidth - 40),
        height: 45,
      };
    };

    if (!mountedRef.current) {
      mountedRef.current = true;
      gsap.set(pill, { width: 138, height: 45 });
      gsap.set([logoSlot, iconSlot], { autoAlpha: 1, scale: 1, filter: 'blur(0px)' });
      gsap.set(items, { autoAlpha: 0, filter: 'blur(5px)' });
      return;
    }

    gsap.killTweensOf([pill, logoSlot, iconSlot, items]);

    if (open) {
      const target = measureOpenSize();
      gsap.to([logoSlot, iconSlot], {
        autoAlpha: 0,
        scale: 0.9,
        filter: 'blur(4px)',
        duration: reducedMotion ? 0 : 0.22,
        ease: 'power2.out',
        overwrite: true,
      });
      gsap.to(pill, {
        width: target.width,
        height: target.height,
        duration: dur,
        ease: 'back.out(1.06)',
        overwrite: true,
      });
      gsap.fromTo(
        items,
        { autoAlpha: 0, filter: 'blur(5px)' },
        {
          autoAlpha: 1,
          filter: 'blur(0px)',
          duration: reducedMotion ? 0 : 0.34,
          delay: reducedMotion ? 0 : 0.1,
          ease: 'power2.out',
          overwrite: true,
        },
      );
    } else {
      gsap.to(items, {
        autoAlpha: 0,
        filter: 'blur(5px)',
        duration: reducedMotion ? 0 : 0.18,
        ease: 'power2.in',
        overwrite: true,
      });
      gsap.to(pill, {
        width: 138,
        height: 45,
        duration: reducedMotion ? 0 : 0.42,
        delay: reducedMotion ? 0 : 0.04,
        ease: 'power3.inOut',
        overwrite: true,
      });
      gsap.to([logoSlot, iconSlot], {
        autoAlpha: 1,
        scale: 1,
        filter: 'blur(0px)',
        duration: reducedMotion ? 0 : 0.28,
        delay: reducedMotion ? 0 : 0.16,
        ease: 'power2.out',
        overwrite: true,
      });
    }
  }, [open, locale]);

  // Keep dimensions responsive on window resize
  useEffect(() => {
    const onResize = () => {
      const pill = pillRef.current;
      const items = itemsRef.current;
      if (!pill || !items) return;
      if (!open) {
        gsap.set(pill, { width: 138, height: 45 });
        return;
      }
      const isMobile = window.innerWidth <= 809;
      if (isMobile) {
        gsap.set(pill, { width: Math.min(200, window.innerWidth - 40), height: 268 });
      } else {
        const links = Array.from(items.querySelectorAll<HTMLElement>('.structa-link'));
        const totalLinksWidth = links.reduce((sum, el) => sum + el.offsetWidth, 0);
        const gapsWidth = Math.max(0, links.length - 1) * 30;
        const measured = Math.ceil(totalLinksWidth + gapsWidth + 64);
        gsap.set(pill, {
          width: Math.min(Math.max(320, measured), window.innerWidth - 40),
          height: 45,
        });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  const handleDesktopMouseLeave = () => {
    if (open && typeof window !== 'undefined' && window.innerWidth > 809) {
      close();
    }
  };

  return (
    <>
      {/* TOP CENTER: Exact Structa Floating Black Capsule Header (ONLY the header) */}
      <header className={`site-header structa-header${open ? ' is-open' : ''}`}>
        <div
          ref={pillRef}
          className={`structa-pill${open ? ' is-open' : ''}`}
          id="site-navigation"
          role={open ? 'dialog' : undefined}
          aria-label={open ? tNav('navMenuAria') : tNav('mainNavAria')}
          onMouseLeave={handleDesktopMouseLeave}
          onClick={!open ? toggle : undefined}
        >
          {/* Closed State Left: RAQAM ZERO Brand Mark */}
          <div ref={logoSlotRef} className="structa-slot structa-logo-slot" aria-hidden={open}>
            <Link
              href="/"
              className="structa-logo-link"
              aria-label={tNav('homeAria')}
              tabIndex={open ? -1 : 0}
              onClick={e => {
                if (!open) {
                  e.stopPropagation();
                }
              }}
            >
              <Image
                src="/images/raqam-zero-mark.png"
                width={26}
                height={26}
                alt="RAQAM ZERO"
                className="structa-mark-img"
                unoptimized
                preload
              />
            </Link>
          </div>

          {/* Closed State Right: Exact Structa 6-Dot Grid Toggle */}
          <div ref={iconSlotRef} className="structa-slot structa-icon-slot">
            <button
              type="button"
              className="structa-toggle menu-button work-header-toggle"
              aria-label={open ? tNav('closeMenu') : tNav('openMenu')}
              aria-expanded={open}
              aria-controls="site-navigation-items"
              tabIndex={open ? -1 : 0}
              onClick={e => {
                e.stopPropagation();
                toggle();
              }}
            >
              <SixDotsIcon />
            </button>
          </div>

          {/* Open State: Horizontal (Desktop) / Vertical (Mobile) Nav Links */}
          <div
            ref={itemsRef}
            id="site-navigation-items"
            className="structa-items menu-panel header-inner"
            inert={!open}
          >
            <button
              type="button"
              className="structa-mobile-close"
              aria-label={tNav('closeMenu')}
              onClick={e => {
                e.stopPropagation();
                close();
              }}
            >
              <CloseXIcon />
            </button>

            <nav className="structa-nav" aria-label={tNav('expandedNavAria')}>
              {navigation.map(item => {
                const isCurrent = item.href === pathname;
                const label = tNav(NAV_KEYS[item.href] ?? 'home');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`structa-link${isCurrent ? ' is-current' : ''}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={e => {
                      e.stopPropagation();
                      close();
                    }}
                  >
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* SEPARATE FROM HEADER: Repositioned Language Switcher & Contact CTA Dock (Bottom-Left) */}
      <aside className="site-utility-dock" aria-label={tNav('languageSwitcher')}>
        {backHref && (
          <Link href={backHref} className="site-utility-back tertiary-link small">
            <span className="tertiary-link-icon header-back-arrow" aria-hidden="true">
              {isRtl ? '→' : '←'}
            </span>
            <span className="tertiary-link-label">{tNav('backToWork')}</span>
          </Link>
        )}

        <div className="site-utility-lang">
          <LanguageSwitcher />
        </div>

        <Link href={primaryCtaHref} className="pill site-utility-cta">
          <span>{primaryCtaLabel}</span>
          <span aria-hidden="true">{isRtl ? '←' : '→'}</span>
        </Link>
      </aside>
    </>
  );
}
