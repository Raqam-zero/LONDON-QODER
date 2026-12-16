'use client';

import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { navigation } from '../lib/projects';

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
  const prevOpenRef = useRef(open);
  const [hiddenAtFooter, setHiddenAtFooter] = useState(false);

  // Hide header only when user has scrolled down into the page Footer
  useEffect(() => {
    const checkFooter = () => {
      if (window.scrollY <= 120) {
        setHiddenAtFooter(false);
        return;
      }
      const footerEl = document.querySelector('footer.footer');
      if (!footerEl) {
        setHiddenAtFooter(false);
        return;
      }
      const rect = footerEl.getBoundingClientRect();
      setHiddenAtFooter(rect.top < window.innerHeight - 80);
    };

    checkFooter();
    window.addEventListener('scroll', checkFooter, { passive: true });
    window.addEventListener('resize', checkFooter);
    return () => {
      window.removeEventListener('scroll', checkFooter);
      window.removeEventListener('resize', checkFooter);
    };
  }, [pathname]);

  // Automatically close menu if header hides at footer
  useEffect(() => {
    if (hiddenAtFooter && open) {
      close();
    }
  }, [hiddenAtFooter, open, close]);

  // Hold open until user clicks outside the Structa pill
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

  // Initial Structa spring-appear animation (StrictMode-safe via gsap.context)
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const logoSlot = logoSlotRef.current;
    const iconSlot = iconSlotRef.current;
    const items = itemsRef.current;
    if (!pill || !logoSlot || !iconSlot || !items) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      gsap.set(pill, { width: 138, height: 45 });
      gsap.set([logoSlot, iconSlot], { autoAlpha: 1, scale: 1, filter: 'blur(0px)' });
      gsap.set(items, { autoAlpha: 0, filter: 'blur(5px)' });

      if (!reducedMotion) {
        gsap.fromTo(
          pill,
          { opacity: 0, y: -22, scale: 0.9 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.72,
            delay: 0.15,
            ease: 'back.out(1.7)',
            clearProps: 'transform,opacity',
          },
        );
      }
    });

    return () => ctx.revert();
  }, []);

  // Exact Structa open/close morphing (runs only when `open` actually changes)
  useLayoutEffect(() => {
    if (prevOpenRef.current === open) return;
    prevOpenRef.current = open;

    const pill = pillRef.current;
    const logoSlot = logoSlotRef.current;
    const iconSlot = iconSlotRef.current;
    const items = itemsRef.current;
    if (!pill || !logoSlot || !iconSlot || !items) return;

    const isMobile = window.innerWidth <= 809;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const measureOpenSize = () => {
      if (isMobile) {
        return {
          width: Math.min(200, window.innerWidth - 40),
          height: 268,
        };
      }
      const links = Array.from(items.querySelectorAll<HTMLElement>('.structa-link'));
      const totalLinksWidth = links.reduce((sum, el) => sum + el.offsetWidth, 0);
      const gapsWidth = Math.max(0, links.length - 1) * 30;
      const measured = Math.ceil(totalLinksWidth + gapsWidth + 72);
      return {
        width: Math.min(Math.max(360, measured), window.innerWidth - 40),
        height: 45,
      };
    };

    const linkEls = Array.from(items.querySelectorAll<HTMLElement>('.structa-link'));
    gsap.killTweensOf([pill, logoSlot, iconSlot, items, ...linkEls]);
    gsap.set(pill, { opacity: 1, y: 0, scale: 1 });

    if (open) {
      const target = measureOpenSize();
      gsap.to([logoSlot, iconSlot], {
        autoAlpha: 0,
        scale: 0.85,
        filter: 'blur(4px)',
        duration: reducedMotion ? 0 : 0.2,
        ease: 'power2.out',
        overwrite: true,
      });
      gsap.to(pill, {
        width: target.width,
        height: target.height,
        duration: reducedMotion ? 0 : 0.54,
        ease: 'back.out(1.24)',
        overwrite: true,
      });
      gsap.fromTo(
        items,
        { autoAlpha: 0, filter: 'blur(6px)' },
        {
          autoAlpha: 1,
          filter: 'blur(0px)',
          duration: reducedMotion ? 0 : 0.36,
          delay: reducedMotion ? 0 : 0.08,
          ease: 'power2.out',
          overwrite: true,
        },
      );
      if (linkEls.length && !reducedMotion) {
        gsap.fromTo(
          linkEls,
          { opacity: 0, y: 4, filter: 'blur(4px)' },
          {
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 0.34,
            stagger: 0.03,
            delay: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,filter',
            overwrite: true,
          },
        );
      }
    } else {
      gsap.to(items, {
        autoAlpha: 0,
        filter: 'blur(5px)',
        duration: reducedMotion ? 0 : 0.16,
        ease: 'power2.in',
        overwrite: true,
      });
      gsap.to(pill, {
        width: 138,
        height: 45,
        duration: reducedMotion ? 0 : 0.46,
        delay: reducedMotion ? 0 : 0.04,
        ease: 'back.out(1.12)',
        overwrite: true,
      });
      gsap.to([logoSlot, iconSlot], {
        autoAlpha: 1,
        scale: 1,
        filter: 'blur(0px)',
        duration: reducedMotion ? 0 : 0.28,
        delay: reducedMotion ? 0 : 0.14,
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
        const measured = Math.ceil(totalLinksWidth + gapsWidth + 72);
        gsap.set(pill, {
          width: Math.min(Math.max(360, measured), window.innerWidth - 40),
          height: 45,
        });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  return (
    <>
      {/* TOP CENTER: Exact Structa Floating Black Capsule Header (hides when scrolling into Footer) */}
      <header
        className={`site-header structa-header${open ? ' is-open' : ''}${hiddenAtFooter ? ' is-hidden-footer' : ''}`}
      >
        <div
          ref={pillRef}
          className={`structa-pill${open ? ' is-open' : ''}`}
          id="site-navigation"
          role={open ? 'dialog' : undefined}
          aria-label={open ? tNav('navMenuAria') : tNav('mainNavAria')}
          onClick={!open ? toggle : undefined}
        >
          {/* Closed State Left: Full-Size RAQAM ZERO Brand Mark (matches 30x30 container) */}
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
                width={30}
                height={30}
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

          {/* Open State: Horizontal (Desktop) / Vertical (Mobile) Nav Links — holds open until clicking outside */}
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

      {/* Case Study Back Link Only (when viewing a single project page) */}
      {backHref && !hiddenAtFooter && (
        <Link href={backHref} className="structa-case-back tertiary-link small">
          <span className="tertiary-link-icon header-back-arrow" aria-hidden="true">
            {isRtl ? '→' : '←'}
          </span>
          <span className="tertiary-link-label">{tNav('backToWork')}</span>
        </Link>
      )}
    </>
  );
}
