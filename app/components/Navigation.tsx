'use client';

import {
  animate,
  LayoutGroup,
  motion,
  MotionConfig,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { applyHeaderGlowPalette } from '../lib/gradient';
import { navigation, palettes } from '../lib/projects';
import LanguageSwitcher from './LanguageSwitcher';

const NAV_KEYS: Record<string, string> = {
  '/': 'home',
  '/work': 'work',
  '/services': 'services',
  '/team': 'team',
  '/contact': 'contact',
  '/press': 'press',
};

const SOCIAL_LINKS = [
  { label: 'GitHub ↗', href: 'https://github.com/Raqam-zero', external: true },
  { label: 'LinkedIn ↗', href: 'https://www.linkedin.com/', external: true },
  { label: 'contact@raqamzero.com', href: 'mailto:contact@raqamzero.com', external: false },
];

type NavVariant = 'base' | 'bridge' | 'expand';

/** Exact Framer Motion spring extracted from Fluid-Pill-Nav-Complete (`nHB6nX5SD.js`) */
const SPRING_FLUID = {
  type: 'spring' as const,
  stiffness: 350,
  damping: 55,
  mass: 0.5,
  delay: 0,
};

const SPRING_GLOW_RESET = {
  type: 'spring' as const,
  stiffness: 300,
  damping: 30,
};

const FOLLOW_LAG = 0.05;
const FOLLOW_SMOOTHING = 0.5;

/** Exact 24x24 Close X icon from Fluid Pill Nav (`UNkcg0f_v.js`) */
function FluidCloseIcon() {
  return (
    <svg
      className="fpn-close-svg"
      display="block"
      role="presentation"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M 14 1.41 L 12.59 0 L 7 5.59 L 1.41 0 L 0 1.41 L 5.59 7 L 0 12.59 L 1.41 14 L 7 8.41 L 12.59 14 L 14 12.59 L 8.41 7 Z"
        fill="currentColor"
        transform="translate(5 5)"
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
  const rootRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  // Pointer-tracking refs matching Fluid Pill Nav `Follower_Cursor.js`
  const isHoveringRef = useRef(false);
  const wasHoveringRef = useRef(false);
  const mouseXRef = useRef(0);
  const mouseYRef = useRef(0);
  const laggedXRef = useRef(0);
  const laggedYRef = useRef(0);

  const glowX = useMotionValue(0);
  const glowY = useMotionValue(0);

  const [variant, setVariant] = useState<NavVariant>('base');
  const [isHovered, setIsHovered] = useState(false);
  const [hasRevealed, setHasRevealed] = useState(false);
  const [hiddenAtFooter, setHiddenAtFooter] = useState(false);

  // Reveal pill as soon as the page preloader finishes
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

    const fallback = setTimeout(() => {
      setHasRevealed(true);
      observer.disconnect();
    }, 900);

    return () => {
      observer.disconnect();
      clearTimeout(fallback);
    };
  }, []);

  // Exact Fluid Pill Nav 3-step sequence: base -> bridge -> (300ms) -> expand
  const triggerExpand = useCallback(() => {
    setVariant(prefersReducedMotion ? 'expand' : 'bridge');
  }, [prefersReducedMotion]);

  const triggerCollapse = useCallback(() => {
    setVariant('base');
  }, []);

  useEffect(() => {
    if (variant !== 'bridge') return;
    const t = setTimeout(() => setVariant('expand'), 300);
    return () => clearTimeout(t);
  }, [variant]);

  // Exact two-stage cursor-following glow loop from `Follower_Cursor.js`
  useAnimationFrame(() => {
    if (prefersReducedMotion || !glowRef.current) return;

    const hovering = isHoveringRef.current && variant === 'base';
    const rect = glowRef.current.getBoundingClientRect();
    const originalLeft = rect.left - glowX.get();
    const originalTop = rect.top - glowY.get();
    const centerX = originalLeft + rect.width / 2;
    const centerY = originalTop + rect.height / 2;

    if (hovering && !wasHoveringRef.current) {
      glowX.stop();
      glowY.stop();
      laggedXRef.current = centerX;
      laggedYRef.current = centerY;
    }

    if (hovering) {
      laggedXRef.current += (mouseXRef.current - laggedXRef.current) * FOLLOW_LAG;
      laggedYRef.current += (mouseYRef.current - laggedYRef.current) * FOLLOW_LAG;
      const targetX = laggedXRef.current - centerX;
      const targetY = laggedYRef.current - centerY;
      glowX.set(glowX.get() + (targetX - glowX.get()) * FOLLOW_SMOOTHING);
      glowY.set(glowY.get() + (targetY - glowY.get()) * FOLLOW_SMOOTHING);
    } else if (wasHoveringRef.current) {
      animate(glowX, 0, SPRING_GLOW_RESET);
      animate(glowY, 0, SPRING_GLOW_RESET);
    }

    wasHoveringRef.current = hovering;
  });

  // Reset header hover glow to default silver on route change (overridden by page IntroGradient / Home scene)
  useEffect(() => {
    applyHeaderGlowPalette(palettes[0]);
  }, [pathname]);

  // Hide header when scrolled into page Footer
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

  // Collapse when hidden at footer
  useEffect(() => {
    if (hiddenAtFooter && variant !== 'base') {
      const t = setTimeout(() => setVariant('base'), 0);
      return () => clearTimeout(t);
    }
  }, [hiddenAtFooter, variant]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (variant === 'base') return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        triggerCollapse();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        triggerCollapse();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [variant, triggerCollapse]);

  const isExpanded = variant === 'expand';
  const isBase = variant === 'base';
  const fluidTransition = prefersReducedMotion ? { duration: 0 } : SPRING_FLUID;

  return (
    <>
      <header
        ref={headerRef}
        className={`site-header fpn-header${isExpanded ? ' is-open' : ''}${hiddenAtFooter ? ' is-hidden-footer' : ''}`}
      >
        <MotionConfig transition={fluidTransition}>
          <LayoutGroup id="fluid-pill-nav">
            <motion.div
              ref={rootRef}
              layout
              id="site-navigation"
              className={`fpn-root fpn-v-${variant}${isHovered && isBase ? ' is-hovered' : ''}`}
              role={isExpanded ? 'dialog' : undefined}
              aria-label={isExpanded ? tNav('navMenuAria') : tNav('mainNavAria')}
              initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
              animate={hasRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              {/* MAIN PILL BAR (order: 0 in base, order: 2 in bridge & expand) */}
              <motion.div
                layout
                className="fpn-main"
                onPointerEnter={e => {
                  isHoveringRef.current = true;
                  mouseXRef.current = e.clientX;
                  mouseYRef.current = e.clientY;
                }}
                onPointerMove={e => {
                  mouseXRef.current = e.clientX;
                  mouseYRef.current = e.clientY;
                }}
                onPointerLeave={() => {
                  isHoveringRef.current = false;
                }}
              >
                {/* Cursor-following bg-gradient glow inside Main pill */}
                <div className="fpn-main-overlay" aria-hidden="true">
                  <motion.div
                    ref={glowRef}
                    className="fpn-main-glow"
                    style={{
                      x: prefersReducedMotion ? 0 : glowX,
                      y: prefersReducedMotion ? 0 : glowY,
                      rotate: -193,
                    }}
                  />
                </div>

                {/* LEFT TRIGGER: 2-line icon + Menu label */}
                <motion.button
                  layout
                  type="button"
                  className="fpn-expand-trigger"
                  aria-label={isExpanded ? tNav('closeMenu') : tNav('openMenu')}
                  aria-expanded={isExpanded}
                  aria-controls="site-navigation-items"
                  tabIndex={isBase ? 0 : -1}
                  animate={{ opacity: isExpanded ? 0 : 1 }}
                  onClick={() => {
                    if (isBase) {
                      triggerExpand();
                    } else {
                      triggerCollapse();
                    }
                  }}
                >
                  <span className="fpn-bars" aria-hidden="true">
                    <span className="fpn-bar fpn-bar-top" />
                    <span className="fpn-bar fpn-bar-bottom" />
                  </span>
                  <span className="fpn-brand-label">{tNav('menu')}</span>
                </motion.button>

                {/* RIGHT CTA BUTTON: White pill in base, transparent white text in expand */}
                <motion.div
                  layout
                  className="fpn-cta-wrap"
                  animate={{
                    backgroundColor: isExpanded ? 'rgba(0, 0, 0, 0)' : 'rgb(255, 255, 255)',
                  }}
                >
                  <Link
                    href="/contact"
                    className={`fpn-cta-link${isExpanded ? ' is-expanded' : ''}`}
                    onClick={() => {
                      if (!isBase) triggerCollapse();
                    }}
                  >
                    {tNav('contactUs')}
                  </Link>
                </motion.div>
              </motion.div>

              {/* EXPANDED SUPERELLIPSE NAVIGATION CARD (24x24 hidden in base, full card in expand) */}
              <motion.div
                layout
                id="site-navigation-items"
                className={`fpn-nav-card menu-panel header-inner${isExpanded ? ' is-active' : ''}`}
                animate={{ opacity: isExpanded ? 1 : 0 }}
                inert={!isExpanded}
              >
                {/* Bottom ambient bg-gradient glow inside expanded card */}
                <div className="fpn-card-glow" aria-hidden="true" />

                {/* Left Column: Primary Navigation Links (40px Inter/display) */}
                <div className="fpn-nav-col">
                  <nav className="fpn-nav-list" aria-label={tNav('expandedNavAria')}>
                    {navigation.map(item => {
                      const isCurrent = item.href === pathname;
                      const label = tNav(NAV_KEYS[item.href] ?? 'home');
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`fpn-nav-link${isCurrent ? ' is-current' : ''}`}
                          aria-current={isCurrent ? 'page' : undefined}
                          onClick={triggerCollapse}
                        >
                          <span className="fpn-link-dot" aria-hidden="true" />
                          <span className="fpn-link-label">{label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                {/* Right Column: Social & Contact Links (14px right-aligned) */}
                <div className="fpn-social-col">
                  <div className="fpn-social-list">
                    {SOCIAL_LINKS.map(item => (
                      <a
                        key={item.href}
                        href={item.href}
                        target={item.external ? '_blank' : undefined}
                        rel={item.external ? 'noopener noreferrer' : undefined}
                        className="fpn-social-link"
                        onClick={triggerCollapse}
                      >
                        <span className="fpn-social-dot" aria-hidden="true" />
                        <span className="fpn-social-label">{item.label}</span>
                      </a>
                    ))}
                  </div>
                  <div className="fpn-mobile-lang">
                    <LanguageSwitcher />
                  </div>
                </div>
              </motion.div>

              {/* TOP CIRCULAR COLLAPSE BUTTON (order: 0 in bridge & expand) */}
              <motion.button
                layout
                type="button"
                className="fpn-collapse-btn"
                aria-label={tNav('closeMenu')}
                tabIndex={isExpanded ? 0 : -1}
                animate={{ opacity: isExpanded ? 1 : 0 }}
                onClick={triggerCollapse}
              >
                <FluidCloseIcon />
              </motion.button>
            </motion.div>
          </LayoutGroup>
        </MotionConfig>
      </header>

      {/* BRAND LOGO: Top-Left in LTR, Top-Right in RTL — hidden on Case Study pages where Back link takes this slot */}
      {!backHref && (
        <Link
          href="/"
          className={`fpn-brand-corner${pathname !== '/' ? ' is-inner-page' : ''}${pathname === '/' && hiddenAtFooter ? ' is-hidden-footer' : ''}`}
          aria-label={tNav('homeAria')}
        >
          <Image
            src="/images/raqam-zero-logo.png"
            width={1839}
            height={405}
            alt="RAQAM ZERO"
            className="fpn-brand-corner-img"
            data-header-brand-logo="true"
            unoptimized
            preload
          />
        </Link>
      )}

      {/* LANGUAGES BAR: Top-Right in LTR, Top-Left in RTL — stays at top of inner pages without following scroll */}
      <div
        className={`fpn-lang-bar${pathname !== '/' ? ' is-inner-page' : ''}${pathname === '/' && hiddenAtFooter ? ' is-hidden-footer' : ''}`}
      >
        <LanguageSwitcher />
      </div>

      {/* Case Study Back Link: Top-Left in LTR, Top-Right in RTL — stays at top of page without following scroll */}
      {backHref && (
        <Link href={backHref} className="fpn-case-back tertiary-link small">
          <span className="tertiary-link-icon header-back-arrow" aria-hidden="true">
            {isRtl ? '→' : '←'}
          </span>
          <span className="tertiary-link-label">{tNav('backToWork')}</span>
        </Link>
      )}
    </>
  );
}
