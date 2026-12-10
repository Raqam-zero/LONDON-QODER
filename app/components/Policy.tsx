'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import Lenis from 'lenis';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import basePolicyData from '../../public/policy/data.json';
import { getLocalizedPolicyData } from '../lib/localizedData';
import type { GradientOptions } from '../lib/gradient';
import Footer from './Footer';
import IntroGradient from './IntroGradient';
import { useAppLocale } from './LocaleProvider';
import Navigation from './Navigation';

interface PolicySpan {
  start: number;
  end: number;
  type: string;
  url: string | null;
}

interface PolicyBlock {
  type: string;
  text: string;
  spans: PolicySpan[];
}

const gradientOptions: GradientOptions = {
  ...basePolicyData.gradient,
  colorOffset: [basePolicyData.gradient.colorOffset[0], basePolicyData.gradient.colorOffset[1]],
  transformPosition: [basePolicyData.gradient.transformPosition[0], basePolicyData.gradient.transformPosition[1]],
};

function renderWithLineBreaks(text: string): ReactNode {
  const lines = text.split('\n');
  if (lines.length === 1) return text;
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 ? <br /> : null}
      {line}
    </Fragment>
  ));
}

function renderInlineSpans(text: string, spans: PolicySpan[]): ReactNode {
  if (!spans.length) return renderWithLineBreaks(text);
  const boundaries = new Set<number>([0, text.length]);
  for (const span of spans) {
    boundaries.add(Math.max(0, Math.min(text.length, span.start)));
    boundaries.add(Math.max(0, Math.min(text.length, span.end)));
  }
  const points = [...boundaries].sort((a, b) => a - b);
  return points.slice(0, -1).map((start, idx) => {
    const end = points[idx + 1];
    if (end <= start) return null;
    let node: ReactNode = renderWithLineBreaks(text.slice(start, end));
    const active = spans.filter(s => s.start <= start && s.end >= end);
    for (const span of active) {
      if (span.type === 'strong') {
        node = <strong>{node}</strong>;
      } else if (span.type === 'em') {
        node = <em>{node}</em>;
      } else if (span.type === 'hyperlink' && span.url) {
        const isMail = span.url.startsWith('mailto:');
        node = (
          <a
            href={span.url}
            target={isMail ? undefined : '_blank'}
            rel={isMail ? undefined : 'noopener noreferrer'}
          >
            {node}
          </a>
        );
      }
    }
    return <Fragment key={start}>{node}</Fragment>;
  });
}

function renderPolicyBlock(block: PolicyBlock, index: number) {
  const content = renderInlineSpans(block.text, block.spans);
  switch (block.type) {
    case 'heading3':
      return <h3 key={index}>{content}</h3>;
    case 'heading4':
      return <h4 key={index}>{content}</h4>;
    case 'paragraph':
    default:
      return <p key={index}>{content}</p>;
  }
}

export default function Policy() {
  const { locale } = useAppLocale();
  const t = useTranslations('policy');
  const tCookie = useTranslations('cookie');
  const policyData = useMemo(() => getLocalizedPolicyData(locale), [locale]);
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const openedScroll = useRef(0);

  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  useEffect(() => {
    const element = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    element.classList.add(touch ? 'is-touch' : 'is-pointer');

    let cancelled = false;
    const instance = new Lenis({ smoothWheel: !reduced.matches });
    lenis.current = instance;

    const onScroll = () => {
      const scroll = touch ? scrollY : instance.animatedScroll;
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && Math.abs(scrollY - openedScroll.current) > innerHeight / 2) {
        setMenuOpen(false);
      }

      if (!touch && !reduced.matches) {
        const footer = element.querySelector<HTMLElement>('.footer');
        const inner = element.querySelector<HTMLElement>('.footer-inner');
        if (footer && inner) {
          const y = Math.min(0, 0.5 * (scroll - footer.offsetTop + innerHeight - inner.offsetHeight));
          inner.style.transform = `translate3d(0,${Math.round(y * 100) / 100}px,0)`;
        }
      }
    };

    const resize = () => {
      instance.resize();
      onScroll();
    };

    const motionChange = () => {
      instance.options.smoothWheel = !reduced.matches;
      if (reduced.matches) {
        element.querySelector<HTMLElement>('.footer-inner')?.style.removeProperty('transform');
      }
      onScroll();
    };

    const bodyObserver = new ResizeObserver(() => {
      instance.resize();
      onScroll();
    });
    bodyObserver.observe(document.body);

    instance.on('scroll', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize);
    reduced.addEventListener('change', motionChange);

    let frame = 0;
    const render = (time: number) => {
      if (!document.hidden) instance.raf(time);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      element.classList.add('is-ready');
      setReady(true);
      setCookies(localStorage.getItem('monopo-cookie-accepted') !== 'yes');
      onScroll();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      bodyObserver.disconnect();
      instance.destroy();
      lenis.current = null;
      window.removeEventListener('scroll', onScroll);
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

  const scrollTo = (target: number, duration = 1.2) =>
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

  return (
    <div ref={root} className="site policy-page">
      <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main className="policy-root">
        <IntroGradient
          options={gradientOptions}
          ruler={false}
          className="policy-intro container"
          ariaLabelledBy="policy-title"
        >
          <div className="policy-intro-inner policy-grid-24">
            <div className="policy-col-18 policy-start-2 policy-col-sm-12">
              <h1 id="policy-title" className="policy-h1">
                {policyData.title}
              </h1>
              <div className="policy-intro-subtitle policy-grid-18">
                <h2 className="policy-h2 policy-col-14 policy-col-sm-12">
                  {policyData.subtitle}
                </h2>
              </div>
            </div>
          </div>
        </IntroGradient>

        <section className="policy-content container policy-grid-24" aria-label={t('detailsAria')}>
          <div className="policy-wysiwyg policy-col-18 policy-start-2 policy-col-sm-12">
            {(policyData.blocks as PolicyBlock[]).map((block, index) => renderPolicyBlock(block, index))}
          </div>
        </section>
      </main>

      <Footer onTop={() => scrollTo(0, 1.2)} />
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
