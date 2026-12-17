'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { navigation } from '../lib/projects';
import LanguageSwitcher from './LanguageSwitcher';

const FooterRobotEyes = dynamic(() => import('./FooterRobotEyes'), {
  ssr: false,
  loading: () => <div className="if-eyes-stage" aria-hidden="true" />,
});

const NAV_KEYS: Record<string, string> = {
  '/': 'home',
  '/work': 'work',
  '/services': 'services',
  '/contact': 'contact',
  '/policy': 'policy',
};

const MEASURE_SIZE = 200;
const WORDMARK_TEXT = 'RAQAM ZERO';
const WORDMARK_CHARS = Array.from(WORDMARK_TEXT);
const WORDMARK_HEAD = WORDMARK_CHARS.slice(0, -1).join('');
const WORDMARK_LAST = WORDMARK_CHARS[WORDMARK_CHARS.length - 1];

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function DiagonalArrowIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5.5 14.5L14.5 5.5M14.5 5.5H7.25M14.5 5.5V12.75"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowUpIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 10V2M6 2L2.5 5.5M6 2L9.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Footer({ onTop }: { onTop: () => void }) {
  const pathname = usePathname();
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const addressLines = t.raw('addressLines') as string[];

  const rootRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const wmWrapRef = useRef<HTMLDivElement>(null);
  const wmRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const pointerRef = useRef({ cx: 0, cy: 0, mx: 0, my: 0, frame: 0 });

  const isInnerPage = pathname !== '/';
  const [glowIn, setGlowIn] = useState(false);
  const [wmIn, setWmIn] = useState(false);
  const [showFloatingTop, setShowFloatingTop] = useState(false);
  const [fontSize, setFontSize] = useState<number | null>(null);

  useEffect(() => {
    if (!isInnerPage) return;
    const onScroll = () => {
      setShowFloatingTop(window.scrollY > 320);
    };
    const rafId = requestAnimationFrame(onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isInnerPage]);

  // Reveal glow and monumental wordmark smoothly on scroll into view (exact Glow_Footer.js logic)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      const id = setTimeout(() => {
        setGlowIn(true);
        setWmIn(true);
      }, 0);
      return () => clearTimeout(id);
    }

    const root = rootRef.current;
    const wrap = wmWrapRef.current;
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.target === root && entry.isIntersecting) {
            setGlowIn(true);
            observer.unobserve(entry.target);
          }
          if (entry.target === wrap && entry.intersectionRatio >= 0.15) {
            setWmIn(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: [0, 0.15, 0.4] },
    );

    if (root) observer.observe(root);
    if (wrap) observer.observe(wrap);

    return () => observer.disconnect();
  }, []);

  // Auto-fit monumental wordmark width cleanly across all viewports (exact Glow_Footer.js algorithm)
  useIsoLayoutEffect(() => {
    const wrap = wmWrapRef.current;
    const measure = measureRef.current;
    if (!wrap || !measure) return;

    let frame = 0;
    let alive = true;

    const fit = () => {
      frame = 0;
      if (!alive) return;
      const available = wrap.clientWidth;
      const measured = measure.offsetWidth;
      if (available <= 0 || measured <= 0) return;
      const next = Math.max(24, Math.round((available / measured) * MEASURE_SIZE * 0.992 * 10) / 10);
      setFontSize(prev => (prev !== null && Math.abs(prev - next) < 0.5 ? prev : next));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };

    fit();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule);
      observer.observe(wrap);
      observer.observe(measure);
    }

    const fonts = typeof document !== 'undefined' ? document.fonts : null;
    if (fonts?.ready) {
      fonts.ready.then(schedule);
    }

    return () => {
      alive = false;
      if (frame) cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
    };
  }, []);

  // rAF-throttled pointer spotlight tracking for Glow Card & RAQAM ZERO wordmark
  const flushPointer = useCallback(() => {
    const p = pointerRef.current;
    p.frame = 0;
    const card = cardRef.current;
    if (card) {
      card.style.setProperty('--gf-cx', `${p.cx.toFixed(1)}px`);
      card.style.setProperty('--gf-cy', `${p.cy.toFixed(1)}px`);
    }
    const wm = wmRef.current;
    if (wm) {
      wm.style.setProperty('--gf-mx', `${p.mx.toFixed(1)}px`);
      wm.style.setProperty('--gf-my', `${p.my.toFixed(1)}px`);
    }
  }, []);

  const onCardPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') return;
      const card = cardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const scale = rect.width > 0 ? card.offsetWidth / rect.width : 1;
      const p = pointerRef.current;
      p.cx = (event.clientX - rect.left) * scale;
      p.cy = (event.clientY - rect.top) * scale;

      const wm = wmRef.current;
      if (wm) {
        const box = wm.getBoundingClientRect();
        p.mx = (event.clientX - box.left) * scale;
        p.my = (event.clientY - box.top) * scale;
      }

      if (card.getAttribute('data-hover') !== 'true') {
        card.setAttribute('data-hover', 'true');
      }
      if (!p.frame) {
        p.frame = requestAnimationFrame(flushPointer);
      }
    },
    [flushPointer],
  );

  const onCardPointerLeave = useCallback(() => {
    const card = cardRef.current;
    if (card) card.setAttribute('data-hover', 'false');
  }, []);

  useEffect(() => {
    const p = pointerRef.current;
    return () => {
      if (p.frame) cancelAnimationFrame(p.frame);
    };
  }, []);

  const wordmarkContent = (
    <>
      {WORDMARK_HEAD}
      <span className="gf-wm-last">{WORDMARK_LAST}</span>
    </>
  );

  return (
    <>
      <footer
        ref={rootRef}
        className="footer if-footer"
        id="contact"
        data-glow-in={glowIn ? 'true' : 'false'}
        data-wm-in={wmIn ? 'true' : 'false'}
      >
        {/* Ambient Background Glow Layer (site cobalt-pearl palette) */}
        <div className="if-ambient-glow" aria-hidden="true">
          <div className="if-glow-motion">
            <div className="if-glow-base" />
            <div className="if-glow-blob if-glow-blob-a" />
            <div className="if-glow-blob if-glow-blob-b" />
            <div className="if-glow-grain" />
          </div>
        </div>

        <div className="footer-inner if-footer-inner">
          {/* SECTION 1: Top Row (interactive-footer-7 layout adapted to RAQAM ZERO) */}
          <div className="if-top-row">
            <div className="if-cta-block">
              <Link href="/" className="if-brand-logo" aria-label={tNav('homeAria')}>
                <Image
                  src="/images/raqam-zero-logo.png"
                  width={1839}
                  height={405}
                  alt="RAQAM ZERO"
                  className="if-brand-logo-img"
                  unoptimized
                />
              </Link>
              <p className="if-eyebrow">{t('heading')}</p>
              <a className="if-email-cta" href="mailto:contact@raqamzero.com">
                <span className="if-email-row">
                  <span className="if-email-text">contact@raqamzero.com</span>
                  <span className="if-email-circle" aria-hidden="true">
                    <span className="if-arrow-slot if-arrow-primary">
                      <DiagonalArrowIcon />
                    </span>
                    <span className="if-arrow-slot if-arrow-secondary">
                      <DiagonalArrowIcon />
                    </span>
                  </span>
                </span>
                <span className="if-email-rule" aria-hidden="true" />
              </a>
              <p className="if-location-note">
                {addressLines.join(' · ')}
              </p>
            </div>

            <div className="if-link-columns">
              <nav className="if-link-col" aria-label={tNav('footerNavAria')}>
                <h3 className="if-col-heading">{tNav('mainNavAria')}</h3>
                <ul className="if-link-list">
                  {navigation.map(item => {
                    const isCurrent = item.href === pathname;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`if-link${isCurrent ? ' is-current' : ''}`}
                        >
                          <span className="if-link-dot" aria-hidden="true" />
                          <span className="if-link-label">{tNav(NAV_KEYS[item.href] ?? 'home')}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="if-link-col">
                <h3 className="if-col-heading">{t('followUs')}</h3>
                <ul className="if-link-list">
                  <li>
                    <a
                      href="https://github.com/Raqam-zero"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="if-link"
                    >
                      <span className="if-link-dot" aria-hidden="true" />
                      <span className="if-link-label">GitHub ↗</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.linkedin.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="if-link"
                    >
                      <span className="if-link-dot" aria-hidden="true" />
                      <span className="if-link-label">LinkedIn ↗</span>
                    </a>
                  </li>
                </ul>
                <div className="if-footer-lang">
                  <LanguageSwitcher />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: Seamless Glow Footer Bottom Section & Hover-Glow Wordmark */}
          <div
            ref={cardRef}
            className="gf-card if-bottom-card"
            onPointerMove={onCardPointerMove}
            onPointerLeave={onCardPointerLeave}
          >
            <div className="gf-bottom">
              <p className="gf-copy">{t('copyright')}</p>
              <div className="gf-legal-actions">
                <Link href="/policy" className="if-legal-link">
                  {tNav('policy')}
                </Link>
                <FooterRobotEyes />
              </div>
            </div>

            <div ref={wmWrapRef} className="gf-wm-wrap" aria-hidden="true">
              <div
                ref={wmRef}
                className="gf-wm"
                style={{
                  fontSize: fontSize !== null ? `${fontSize}px` : 'clamp(44px, 12.5vw, 188px)',
                }}
              >
                <span className="gf-wm-base">{wordmarkContent}</span>
                <span className="gf-wm-hi">{wordmarkContent}</span>
              </div>
              <span
                ref={measureRef}
                className="gf-wm-measure"
                style={{ fontSize: `${MEASURE_SIZE}px` }}
              >
                {wordmarkContent}
              </span>
            </div>
          </div>
        </div>
      </footer>

      {isInnerPage && (
        <button
          type="button"
          className={`floating-top-btn${showFloatingTop ? ' is-visible' : ''}`}
          onClick={onTop}
          aria-label={t('top').replace(/\s*↑\s*$/, '')}
          tabIndex={showFloatingTop ? 0 : -1}
        >
          <span>{t('top').replace(/\s*↑\s*$/, '')}</span>
          <span className="gf-top-icon" aria-hidden="true">
            <span className="gf-arrow gf-arrow-1">
              <ArrowUpIcon />
            </span>
            <span className="gf-arrow gf-arrow-2">
              <ArrowUpIcon />
            </span>
          </span>
        </button>
      )}
    </>
  );
}
