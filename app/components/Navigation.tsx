'use client';

import { motion, useReducedMotion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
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

type NavPhase = 'closed' | 'transition-open' | 'open' | 'transition-close';

/** Exact Framer Motion springs extracted from structaaa.framer.website Dynamic Nav (`Qy`) */
const SPRING_CLOSED = { type: 'spring' as const, stiffness: 200, damping: 20, mass: 1, delay: 0 }; // Ay
const SPRING_MORPH = { type: 'spring' as const, stiffness: 300, damping: 25, mass: 1, delay: 0 }; // jy
const SPRING_APPEAR = { type: 'spring' as const, stiffness: 150, damping: 15, mass: 1, delay: 0.2 }; // Ny
const SPRING_SLOT_IN = { type: 'spring' as const, stiffness: 200, damping: 20, mass: 1, delay: 0.1 }; // Iy
const SPRING_SLOT_OUT = { type: 'spring' as const, stiffness: 150, damping: 20, mass: 1, delay: 0 }; // Ly
const SPRING_LINK = { type: 'spring' as const, stiffness: 200, damping: 20, mass: 1 }; // Hy
const SPRING_HOVER = { type: 'spring' as const, duration: 0.4, bounce: 0.2 }; // By

const SHADOW_REST =
  '0px 0.301094px 1.50547px -1.33333px rgba(0, 0, 0, 0.38), 0px 1.14427px 5.72133px -2.66667px rgba(0, 0, 0, 0.33), 0px 5px 25px -4px rgba(0, 0, 0, 0.1)';
const SHADOW_HOVER =
  '0px 0.301094px 1.50547px -0.583333px rgba(0, 0, 0, 0.18), 0px 1.14427px 5.72133px -1.16667px rgba(0, 0, 0, 0.21), 0px 5px 25px -1.75px rgba(0, 0, 0, 0.33)';

/** Exact verbatim SVG from structaaa.framer.website (`id="958976839"` — Dots Six) */
function StructaDotsSixIcon() {
  return (
    <svg
      className="structa-dots-svg"
      display="block"
      role="presentation"
      viewBox="0 0 24 24"
      width="30"
      height="30"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M 0 1.125 C 0 0.504 0.504 0 1.125 0 C 1.746 0 2.25 0.504 2.25 1.125 C 2.25 1.746 1.746 2.25 1.125 2.25 C 0.504 2.25 0 1.746 0 1.125 Z"
        fill="currentColor"
        transform="translate(4.5 7.5)"
      />
      <path
        d="M 0 1.125 C 0 0.504 0.504 0 1.125 0 C 1.746 0 2.25 0.504 2.25 1.125 C 2.25 1.746 1.746 2.25 1.125 2.25 C 0.504 2.25 0 1.746 0 1.125 Z"
        fill="currentColor"
        transform="translate(10.875 7.5)"
      />
      <path
        d="M 0 1.125 C 0 0.504 0.504 0 1.125 0 C 1.746 0 2.25 0.504 2.25 1.125 C 2.25 1.746 1.746 2.25 1.125 2.25 C 0.504 2.25 0 1.746 0 1.125 Z"
        fill="currentColor"
        transform="translate(17.25 7.5)"
      />
      <path
        d="M 0 1.125 C 0 0.504 0.504 0 1.125 0 C 1.746 0 2.25 0.504 2.25 1.125 C 2.25 1.746 1.746 2.25 1.125 2.25 C 0.504 2.25 0 1.746 0 1.125 Z"
        fill="currentColor"
        transform="translate(4.5 14.25)"
      />
      <path
        d="M 0 1.125 C 0 0.504 0.504 0 1.125 0 C 1.746 0 2.25 0.504 2.25 1.125 C 2.25 1.746 1.746 2.25 1.125 2.25 C 0.504 2.25 0 1.746 0 1.125 Z"
        fill="currentColor"
        transform="translate(10.875 14.25)"
      />
      <path
        d="M 0 1.125 C 0 0.504 0.504 0 1.125 0 C 1.746 0 2.25 0.504 2.25 1.125 C 2.25 1.746 1.746 2.25 1.125 2.25 C 0.504 2.25 0 1.746 0 1.125 Z"
        fill="currentColor"
        transform="translate(17.25 14.25)"
      />
    </svg>
  );
}

/** Exact verbatim SVG from structaaa.framer.website (`id="3527454627"` — Close) */
function StructaCloseIcon() {
  return (
    <svg
      className="structa-close-svg"
      display="block"
      role="presentation"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M 10.5 0 L 0 10.5"
        fill="transparent"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        transform="translate(6.75 6.75)"
      />
      <path
        d="M 0 0 L 10.5 10.5"
        fill="transparent"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        transform="translate(6.75 6.75)"
      />
    </svg>
  );
}

export default function Navigation({
  open: _open,
  visible: _visible,
  toggle: _toggle,
  close: _close,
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
  void _open;
  void _visible;
  void _toggle;
  void _close;
  void _compact;

  const pathname = usePathname();
  const locale = useLocale();
  const isRtl = locale === 'ar';
  const tNav = useTranslations('nav');
  const prefersReducedMotion = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [phase, setPhase] = useState<NavPhase>('closed');
  const [isMobile, setIsMobile] = useState(false);
  const [hasRevealed, setHasRevealed] = useState(false);
  const [hiddenAtFooter, setHiddenAtFooter] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Track mobile breakpoint matching Structa (`max-width: 809.98px`)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 809.98px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Trigger Structa's initial first-load entrance animation right as the page preloader clears
  useEffect(() => {
    const siteEl = headerRef.current?.closest('.site');
    if (!siteEl || siteEl.classList.contains('is-ready')) {
      const t = setTimeout(() => setHasRevealed(true), 60);
      return () => clearTimeout(t);
    }

    const observer = new MutationObserver(() => {
      if (siteEl.classList.contains('is-ready')) {
        setHasRevealed(true);
        observer.disconnect();
      }
    });
    observer.observe(siteEl, { attributes: true, attributeFilter: ['class'] });

    // Safety fallback so header is always revealed even if preloader class differs
    const fallback = setTimeout(() => {
      setHasRevealed(true);
      observer.disconnect();
    }, 900);

    return () => {
      observer.disconnect();
      clearTimeout(fallback);
    };
  }, []);

  // Exact Structa 2-stage open sequence: closed (138px) -> transition-open (95px pinch) -> open (expanded)
  const triggerOpen = useCallback(() => {
    clearTimer();
    if (isMobile || prefersReducedMotion) {
      setPhase('open');
      return;
    }
    setPhase('transition-open');
    timerRef.current = setTimeout(() => {
      setPhase('open');
      timerRef.current = null;
    }, 420);
  }, [clearTimer, isMobile, prefersReducedMotion]);

  // Exact Structa 2-stage close sequence: open -> transition-close (95px pinch) -> closed (138px)
  const triggerClose = useCallback(() => {
    clearTimer();
    if (isMobile || prefersReducedMotion) {
      setPhase('closed');
      return;
    }
    setPhase('transition-close');
    timerRef.current = setTimeout(() => {
      setPhase('closed');
      timerRef.current = null;
    }, 420);
  }, [clearTimer, isMobile, prefersReducedMotion]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  // Hide header when scrolled into page Footer (never hides at top of page)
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

  // Close menu if hidden at footer
  useEffect(() => {
    if (hiddenAtFooter && phase !== 'closed') {
      clearTimer();
      const t = setTimeout(() => setPhase('closed'), 0);
      return () => clearTimeout(t);
    }
  }, [hiddenAtFooter, phase, clearTimer]);

  // Hold open until user clicks outside the pill or presses Escape
  useEffect(() => {
    if (phase === 'closed') return;
    const onPointerDown = (event: PointerEvent) => {
      if (pillRef.current && !pillRef.current.contains(event.target as Node)) {
        triggerClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        triggerClose();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, triggerClose]);

  const isClosed = phase === 'closed';
  const isTransitionOpen = phase === 'transition-open';
  const isTransitionClose = phase === 'transition-close';
  const isOpen = phase === 'open';
  const isMorphing = isTransitionOpen || isTransitionClose;

  // Structa: Logo & Icon unmount during `Transition - Close` (`W = P !== 'sQ6mFBOML'`)
  const showSlots = !isTransitionClose;
  // Structa: Menu items mount only when `open` (`G = ['it4c_5B2d','WBcAS55v0'].includes(P)`)
  const showMenuItems = isOpen;

  const pillTransition = prefersReducedMotion
    ? { duration: 0 }
    : isClosed
      ? SPRING_CLOSED
      : SPRING_MORPH;

  const slotBlurTransition = prefersReducedMotion
    ? { duration: 0 }
    : isTransitionOpen
      ? SPRING_SLOT_OUT
      : SPRING_SLOT_IN;

  const slotInnerBlur = isOpen ? 'blur(10px)' : isTransitionOpen ? 'blur(5px)' : 'blur(0px)';
  const slotInnerOpacity = isClosed ? 1 : 0;

  // Per-link converging X offset matching Structa (`Uy: +10`, `Wy: +5`, `Gy: -5`, `Ky: -10`)
  const linkOffsets = [10, 5, -5, -10];

  return (
    <>
      {/* TOP CENTER: Exact Structa Dynamic Nav Floating Capsule */}
      <header
        ref={headerRef}
        className={`site-header structa-header${isOpen ? ' is-open' : ''}${hiddenAtFooter ? ' is-hidden-footer' : ''}`}
      >
        <motion.div
          ref={pillRef}
          layout
          id="site-navigation"
          className={`structa-pill structa-phase-${phase}${isMobile ? ' is-mobile' : ''}`}
          role={isOpen ? 'dialog' : undefined}
          aria-label={isOpen ? tNav('navMenuAria') : tNav('mainNavAria')}
          initial={
            prefersReducedMotion
              ? { opacity: 1, scale: 1 }
              : { opacity: 0, scale: 0.9, y: -14 }
          }
          animate={
            hasRevealed
              ? {
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  boxShadow: SHADOW_REST,
                }
              : { opacity: 0, scale: 0.9, y: -14 }
          }
          whileHover={
            isClosed && !isMobile
              ? { scale: 1.03, boxShadow: SHADOW_HOVER }
              : undefined
          }
          whileTap={isClosed && !isMobile ? { scale: 0.98 } : undefined}
          transition={pillTransition}
          onClick={isClosed && !isMobile ? triggerOpen : undefined}
        >
          {/* LOGO SLOT: Left in LTR, Right in RTL */}
          {showSlots && (
            <motion.div
              layout="position"
              className="structa-slot structa-logo-slot"
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1, x: 0 }
                  : { opacity: 0, scale: 0.9, x: isRtl ? -10 : 10 }
              }
              animate={
                hasRevealed
                  ? {
                      opacity: 1,
                      scale: isClosed ? 1 : 0.9,
                      x: 0,
                    }
                  : { opacity: 0, scale: 0.9, x: isRtl ? -10 : 10 }
              }
              transition={
                isClosed && hasRevealed
                  ? prefersReducedMotion
                    ? { duration: 0 }
                    : SPRING_APPEAR
                  : pillTransition
              }
              aria-hidden={!isClosed}
            >
              <motion.div
                className="structa-logo-inner"
                animate={{
                  opacity: slotInnerOpacity,
                  filter: slotInnerBlur,
                }}
                transition={slotBlurTransition}
              >
                <Link
                  href="/"
                  className="structa-logo-link"
                  aria-label={tNav('homeAria')}
                  tabIndex={isClosed ? 0 : -1}
                  onClick={e => {
                    if (isClosed) {
                      e.stopPropagation();
                    }
                  }}
                >
                  <Image
                    src="/images/raqam-zero-mark.png"
                    width={28}
                    height={28}
                    alt="RAQAM ZERO"
                    className="structa-mark-img"
                    unoptimized
                    preload
                  />
                </Link>
              </motion.div>
            </motion.div>
          )}

          {/* CENTER: Menu Items (mounted when Open, blooming outward from center with blur->sharp spring) */}
          {!isMorphing && (
            <motion.div
              layout="position"
              id="site-navigation-items"
              className={`structa-items menu-panel header-inner${showMenuItems ? ' is-active' : ''}`}
              animate={{
                filter: showMenuItems ? 'blur(0px)' : 'blur(5px)',
              }}
              transition={pillTransition}
              inert={!showMenuItems}
            >
              {showMenuItems && isMobile && (
                <button
                  type="button"
                  className="structa-mobile-close"
                  aria-label={tNav('closeMenu')}
                  onClick={e => {
                    e.stopPropagation();
                    triggerClose();
                  }}
                >
                  <StructaCloseIcon />
                </button>
              )}

              {showMenuItems && (
                <nav className="structa-nav" aria-label={tNav('expandedNavAria')}>
                  {navigation.map((item, idx) => {
                    const isCurrent = item.href === pathname;
                    const label = tNav(NAV_KEYS[item.href] ?? 'home');
                    const startX = isMobile ? 0 : (linkOffsets[idx] ?? 0);
                    return (
                      <motion.div
                        key={item.href}
                        className="structa-link-wrap"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1, x: 0, filter: 'blur(0px)' }
                            : { opacity: 0.001, x: startX, filter: 'blur(10px)' }
                        }
                        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                        whileHover={{ opacity: 0.5, transition: SPRING_HOVER }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { ...SPRING_LINK, delay: 0.14 + idx * 0.035 }
                        }
                      >
                        <Link
                          href={item.href}
                          className={`structa-link${isCurrent ? ' is-current' : ''}`}
                          aria-current={isCurrent ? 'page' : undefined}
                          onClick={e => {
                            e.stopPropagation();
                            triggerClose();
                          }}
                        >
                          {label}
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>
              )}
            </motion.div>
          )}

          {/* ICON SLOT: Right in LTR, Left in RTL */}
          {showSlots && (
            <motion.div
              layout="position"
              className="structa-slot structa-icon-slot"
              initial={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1, x: 0 }
                  : { opacity: 0, scale: 0.9, x: isRtl ? 10 : -10 }
              }
              animate={
                hasRevealed
                  ? {
                      opacity: 1,
                      scale: isClosed ? 1 : 0.9,
                      x: 0,
                    }
                  : { opacity: 0, scale: 0.9, x: isRtl ? 10 : -10 }
              }
              transition={
                isClosed && hasRevealed
                  ? prefersReducedMotion
                    ? { duration: 0 }
                    : SPRING_APPEAR
                  : pillTransition
              }
              aria-hidden={!isClosed}
            >
              <motion.div
                className="structa-icon-inner"
                animate={{
                  opacity: slotInnerOpacity,
                  filter: slotInnerBlur,
                }}
                transition={slotBlurTransition}
              >
                <button
                  type="button"
                  className="structa-toggle menu-button work-header-toggle"
                  aria-label={isOpen ? tNav('closeMenu') : tNav('openMenu')}
                  aria-expanded={isOpen}
                  aria-controls="site-navigation-items"
                  tabIndex={isClosed ? 0 : -1}
                  onClick={e => {
                    e.stopPropagation();
                    if (isClosed) {
                      triggerOpen();
                    } else if (isOpen) {
                      triggerClose();
                    }
                  }}
                >
                  <StructaDotsSixIcon />
                </button>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      </header>

      {/* LANGUAGES BAR: Right in LTR, Left in RTL (separate from header pill) */}
      <div className={`structa-lang-bar${hiddenAtFooter ? ' is-hidden-footer' : ''}`}>
        <LanguageSwitcher />
      </div>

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
