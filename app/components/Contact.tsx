'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Preloader from './Preloader';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import Lenis from 'lenis';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { getLocalizedContactData } from '../lib/localizedData';
// Preserved temporarily in case we want to restore earlier graphics:
// import CirclesLottie from './CirclesLottie';
// import ContactVisual from './ContactVisuals';
import Footer from './Footer';

const ContactRobotPart = dynamic(() => import('./ContactRobotPart'), {
  ssr: false,
  loading: () => <div className="contact-robot-stage contact-circles" aria-hidden="true" />,
});
import { useAppLocale } from './LocaleProvider';
import Navigation from './Navigation';
import WordSwap from './WordSwap';
import WorkType from './WorkType';

interface RichSpan {
  start: number;
  end: number;
  type: string;
}

interface RichBlock {
  type: string;
  text: string;
  spans: RichSpan[];
}

function renderRichText(blocks: RichBlock[]) {
  return blocks.map((block, blockIndex) => {
    const { text, spans } = block;
    if (!spans.length) return <p key={blockIndex}>{text}</p>;
    const boundaries = new Set<number>([0, text.length]);
    for (const span of spans) {
      boundaries.add(Math.max(0, Math.min(text.length, span.start)));
      boundaries.add(Math.max(0, Math.min(text.length, span.end)));
    }
    const points = [...boundaries].sort((a, b) => a - b);
    return (
      <p key={blockIndex}>
        {points.slice(0, -1).map((start, idx) => {
          const end = points[idx + 1];
          if (end <= start) return null;
          let node: ReactNode = text.slice(start, end);
          const active = spans.filter(s => s.start <= start && s.end >= end);
          for (const span of active) {
            if (span.type === 'strong') node = <strong>{node}</strong>;
            else if (span.type === 'em') node = <em>{node}</em>;
          }
          return <Fragment key={start}>{node}</Fragment>;
        })}
      </p>
    );
  });
}

function documentTop(element: HTMLElement) {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

export default function Contact() {
  const { locale } = useAppLocale();
  const t = useTranslations('contact');
  const tCookie = useTranslations('cookie');
  const contactData = useMemo(() => getLocalizedContactData(locale), [locale]);
  const swap1 = t.raw('swap1') as string[];
  const swap2 = t.raw('swap2') as string[];
  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const openedScroll = useRef(0);
  const currentIndexRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [rulerStep, setRulerStep] = useState(0);

  const [form, setForm] = useState({ firstname: '', lastname: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(false);
  const [formValid, setFormValid] = useState(false);

  useEffect(() => {
    const element = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    element.classList.add(touch ? 'is-touch' : 'is-pointer');

    let cancelled = false;
    let height = innerHeight;
    let width = innerWidth;
    element.style.setProperty('--stage-height', `${height}px`);

    const instance = new Lenis({ smoothWheel: !reduced.matches });
    lenis.current = instance;

    let cuePoints: number[] = [];
    let wheelTimer: ReturnType<typeof setTimeout> | null = null;

    const measure = () => {
      const halfH = innerHeight / 2;
      const sections = [...element.querySelectorAll<HTMLElement>('.contact-section')];
      cuePoints = sections.map(section => documentTop(section) - halfH);
      if (rulerRef.current) {
        setRulerStep(rulerRef.current.offsetHeight / 2);
      }
    };

    const onScroll = () => {
      const scroll = touch ? scrollY : instance.animatedScroll;
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && Math.abs(scrollY - openedScroll.current) > innerHeight / 2) {
        setMenuOpen(false);
      }

      if (cuePoints.length) {
        for (let i = 0; i < cuePoints.length; i++) {
          const next = cuePoints[i + 1] ?? 9999999;
          if (scroll >= cuePoints[i] && scroll < next) {
            if (currentIndexRef.current !== i) {
              currentIndexRef.current = i;
              setCurrentIndex(i);
            }
            break;
          }
        }
      }

      if (!reduced.matches && rulerRef.current && innerWidth >= 980) {
        const cursor = element.querySelector<HTMLElement>('.contact-ruler-cursor');
        if (cursor && innerHeight > 0) {
          const progress = Math.max(0, Math.min(2, scroll / innerHeight));
          const y = Math.round(((rulerRef.current.offsetHeight / 2) * progress) * 100) / 100;
          cursor.dataset.scrub = 'true';
          cursor.style.transform = `translateY(${y}px) translateZ(0)`;
        }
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

    const onWheel = () => {
      if (touch || reduced.matches || innerWidth < 980) return;
      if (wheelTimer) clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        const footer = element.querySelector<HTMLElement>('.footer');
        const footerH = footer?.offsetHeight ?? 0;
        const maxSnapScroll = document.documentElement.scrollHeight - innerHeight - footerH;
        const currentScroll = instance.animatedScroll;
        if (currentScroll <= maxSnapScroll && cuePoints.length) {
          const target = cuePoints[currentIndexRef.current] + innerHeight / 2;
          instance.scrollTo(target, {
            duration: 0.3,
            easing: t => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
          });
        }
      }, 100);
    };

    const resize = () => {
      if (!touch || width !== innerWidth) height = innerHeight;
      width = innerWidth;
      element.style.setProperty('--stage-height', `${height}px`);
      instance.resize();
      measure();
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
      measure();
      onScroll();
    });
    bodyObserver.observe(document.body);

    instance.on('scroll', onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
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
      setCookies(localStorage.getItem('raqamzero-cookie-accepted') !== 'yes');
      measure();
      onScroll();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      if (wheelTimer) clearTimeout(wheelTimer);
      bodyObserver.disconnect();
      instance.destroy();
      lenis.current = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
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

  const scrollTo = (target: number, duration = 0.6) =>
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
    localStorage.setItem('raqamzero-cookie-accepted', 'yes');
    setCookies(false);
  };

  const onFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormValid(false);
    setFormError(false);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error('Request failed');
      setForm({ firstname: '', lastname: '', email: '', phone: '', message: '' });
      setFormValid(true);
    } catch {
      setFormError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={root} className="site contact-page">
      <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <div className={`contact-stage is-section-${currentIndex}`}>
          {/* Section 1: Direct contact & address */}
          <section className="contact-section contact-section--1 container" aria-label={t('directAria')}>
            <div className="contact-section-inner">
              <div className="row">
                <div className="col contact-main-col">
                  {/* Preserved original graphic: <CirclesLottie className="contact-circles" white /> */}
                  <ContactRobotPart variant="head" className="contact-circles" />

                  <div className="contact-item">
                    <div className="row is-between">
                      <div className="col contact-item-copy text contact-text-gray">
                        {contactData.contactText.map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                      <div className="col contact-item-link">
                        <a
                          href={contactData.contactEmail.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tertiary-link tertiary-link--black micro"
                        >
                          <span className="tertiary-link-label">{contactData.contactEmail.label}</span>
                          <span className="tertiary-link-icon contact-tertiary-icon" aria-hidden="true">↗</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="contact-item">
                    <div className="row is-between">
                      <div className="col contact-item-copy">
                        <address className="contact-address text contact-text-gray">
                          {contactData.address}
                        </address>
                      </div>
                      <div className="col contact-item-link">
                        <a
                          href={contactData.googleMaps.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tertiary-link tertiary-link--black micro"
                        >
                          <span className="tertiary-link-label">{contactData.googleMaps.label}</span>
                          <span className="tertiary-link-icon contact-tertiary-icon" aria-hidden="true">↗</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="contact-scroll-arrow"
              onClick={() => scrollTo(innerHeight, 0.6)}
              aria-label={t('scrollToFormAria')}
            >
              <Image src="/images/arrow-scroll-black.png" width={34} height={105} alt="" preload />
            </button>
          </section>

          {/* Section 2: Dark project inquiry form */}
          <section className="contact-section contact-section--2 container" aria-labelledby="contact-form-title">
            <div className="contact-section-inner">
              <div className="row">
                <div className="col contact-main-col">
                  <form
                    id="contactform"
                    name="contact"
                    className={`contact-form${formError ? ' is-error' : ''}${formValid ? ' is-valid' : ''}`}
                    onSubmit={onFormSubmit}
                  >
                    <div className="row is-middle">
                      <div className="col contact-form-half">
                        <div className="contact-form-info">
                          <h2 id="contact-form-title" className="contact-form-info-title h5 is-semibold">
                            <WorkType text={contactData.form.title} />
                          </h2>
                          <div className="text">
                            {contactData.form.paragraphs.map((paragraph, index) => (
                              <p key={index}>{paragraph}</p>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="col contact-form-circles">
                        {/* Preserved original graphic: <CirclesLottie className="contact-circles contact-circles--2" white={false} /> */}
                        <ContactRobotPart variant="visor" className="contact-circles contact-circles--2" dark />
                      </div>
                    </div>

                    <div className="contact-form-content row">
                      <div className="col contact-form-half">
                        <div className="contact-form-line">
                          <label className="micro" htmlFor="firstname">{t('firstName')}</label>
                          <input
                            id="firstname"
                            name="firstname"
                            type="text"
                            required
                            className="contact-input"
                            value={form.firstname}
                            onChange={e => setForm(prev => ({ ...prev, firstname: e.target.value }))}
                          />
                        </div>
                        <div className="contact-form-line">
                          <label className="micro" htmlFor="lastname">{t('lastName')}</label>
                          <input
                            id="lastname"
                            name="lastname"
                            type="text"
                            required
                            className="contact-input"
                            value={form.lastname}
                            onChange={e => setForm(prev => ({ ...prev, lastname: e.target.value }))}
                          />
                        </div>
                        <div className="contact-form-line">
                          <label className="micro" htmlFor="email">{t('email')}</label>
                          <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            className="contact-input"
                            value={form.email}
                            onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                          />
                        </div>
                        <div className="contact-form-line">
                          <label className="micro" htmlFor="phone">{t('phone')}</label>
                          <input
                            id="phone"
                            name="phone"
                            type="tel"
                            className="contact-input"
                            value={form.phone}
                            onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div className="col contact-form-right-col">
                        <div className="contact-form-right contact-form-line">
                          <label className="micro" htmlFor="message">{t('message')}</label>
                          <textarea
                            id="message"
                            name="message"
                            required
                            className="contact-textarea"
                            value={form.message}
                            onChange={e => setForm(prev => ({ ...prev, message: e.target.value }))}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="contact-form-foot">
                      <button type="submit" className="pill" disabled={submitting}>
                        <span>{t('submit')}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                      <p className="contact-form-error text" role="alert">
                        {t('error')}
                      </p>
                      <p className="contact-form-valid text" role="status">
                        {t('success')}
                      </p>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Careers & Freelance */}
          <section className="contact-section contact-section--3 container" aria-label={t('careersAria')}>
            <div className="contact-section-inner">
              <div className="row">
                <div className="col contact-main-col">
                  <div className="row">
                    <div className="col contact-careers-col">
                      <div className="contact-form-info">
                        <h2 className="contact-form-info-title h5 is-semibold">
                          <WorkType text={contactData.careers.title} />
                        </h2>
                        <div className="contact-wysiwyg text">{renderRichText(contactData.careers.blocks)}</div>
                      </div>
                    </div>
                    <div className="col contact-freelance-col">
                      <div className="contact-form-info contact-form-info--2">
                        <h2 className="contact-form-info-title h5 is-semibold">
                          <WorkType text={contactData.freelance.title} />
                        </h2>
                        <div className="contact-wysiwyg text">{renderRichText(contactData.freelance.blocks)}</div>
                      </div>
                    </div>
                  </div>
                  {/* Preserved original graphic: <CirclesLottie className="contact-circles contact-circles--3" white /> */}
                  <ContactRobotPart variant="full" className="contact-circles contact-circles--3" />
                </div>
              </div>
            </div>
          </section>

          {/* Sticky Left Panel: 3-stop vertical ruler + WordSwap H1 */}
          <div className="contact-left container">
            <div className="contact-left-inner">
              <div className="contact-left-sticky">
                <div className="row is-middle">
                  <div ref={rulerRef} className="col contact-ruler-col">
                    <div className="contact-ruler" aria-hidden="true">
                      {[0, 1].map(cm => (
                        <div key={cm} className="contact-ruler-cm">
                          {Array.from({ length: 16 }, (_, mm) => (
                            <div key={mm} className="contact-ruler-mm" />
                          ))}
                        </div>
                      ))}
                      <div className="contact-ruler-cm" />
                      <div
                        className="contact-ruler-cursor"
                        style={{ transform: `translateY(${Math.round(rulerStep * currentIndex * 100) / 100}px) translateZ(0)` }}
                      />
                    </div>
                  </div>
                  <div className="col contact-title-col">
                    <h1 className="contact-title">
                      <span>
                        <WorkType text={t('titlePrefix')} />{' '}
                      </span>
                      <WordSwap words={swap1} currentIndex={currentIndex} />{' '}
                      <WordSwap words={swap2} currentIndex={currentIndex} />
                      <span>
                        <br />
                        {t('titleSuffix')}
                      </span>
                    </h1>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer onTop={() => scrollTo(0, 1.2)} />
      <div className={`cookie-banner${cookies ? ' is-active' : ''}`} role="region" aria-label={tCookie('ariaLabel')} inert={!cookies}>
        <div className="cookie-inner text">
          <p>
            {tCookie('text')}
            <br />
            <a
              href="/policy"
            >
              {tCookie('learnMore')}
            </a>
          </p>
          <button type="button" className="pill" onClick={acceptCookies}>
            <span>{tCookie('accept')}</span>
          </button>
        </div>
      </div>
      <Preloader ready={ready} />
    </div>
  );
}
