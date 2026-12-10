'use client';

import Image from 'next/image';
import Lenis from 'lenis';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isTouchOnlyDevice } from '../lib/device';
import { getLocalizedPressData } from '../lib/localizedData';
import CirclesLottie from './CirclesLottie';
import Footer from './Footer';
import { useAppLocale } from './LocaleProvider';
import Navigation from './Navigation';
import PressItem from './PressItem';
import type { PressArticle } from './PressItem';
import PressSeries from './PressSeries';
import WorkType from './WorkType';

function documentTop(element: HTMLElement) {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return top;
}

export default function Press() {
  const { locale } = useAppLocale();
  const t = useTranslations('press');
  const tCookie = useTranslations('cookie');
  const pressData = useMemo(() => getLocalizedPressData(locale), [locale]);
  const allArticles: PressArticle[] = pressData.news;
  const featuredSet = useMemo(() => new Set(pressData.featuredIds), [pressData]);
  const featuredArticles = useMemo(
    () =>
      pressData.featuredIds
        .map(id => allArticles.find(item => item.id === id))
        .filter((item): item is PressArticle => Boolean(item)),
    [pressData, allArticles],
  );
  const nonFeaturedArticles = useMemo(
    () => allArticles.filter(item => !featuredSet.has(item.id)),
    [allArticles, featuredSet],
  );
  const primarySeries = pressData.series[0];

  const root = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const touchRef = useRef(false);
  const openedScroll = useRef(0);
  const seriesRef = useRef<HTMLDivElement>(null);
  const collapseContentRef = useRef<HTMLDivElement>(null);
  const collapseInnerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  const [currentCategory, setCurrentCategory] = useState('');
  const [pageLength, setPageLength] = useState(16);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [discoverCursor, setDiscoverCursor] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of allArticles) {
      counts[item.category.uid] = (counts[item.category.uid] || 0) + 1;
    }
    return counts;
  }, [allArticles]);

  const filteredArticles = useMemo(() => {
    if (!currentCategory) return allArticles;
    return allArticles.filter(item => item.category.uid === currentCategory);
  }, [currentCategory, allArticles]);

  const getScroll = useCallback(() => {
    if (touchRef.current || !lenis.current) return typeof window !== 'undefined' ? window.scrollY : 0;
    return lenis.current.animatedScroll;
  }, []);

  useEffect(() => {
    const element = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    touchRef.current = touch;
    element.classList.add(touch ? 'is-touch' : 'is-pointer');

    let cancelled = false;
    let height = innerHeight;
    let width = innerWidth;
    element.style.setProperty('--stage-height', `${height}px`);

    const instance = new Lenis({ smoothWheel: !reduced.matches });
    lenis.current = instance;

    let pointerX = innerWidth / 2;
    let pointerY = innerHeight / 2;
    let smoothX = pointerX;
    let smoothY = pointerY;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
    };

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
      if (!touch || width !== innerWidth) height = innerHeight;
      width = innerWidth;
      element.style.setProperty('--stage-height', `${height}px`);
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
    if (!touch) window.addEventListener('pointermove', onPointerMove, { passive: true });
    reduced.addEventListener('change', motionChange);

    let frame = 0;
    const render = (time: number) => {
      if (!document.hidden) {
        instance.raf(time);
        if (!touch && cursorRef.current) {
          smoothX += 0.15 * (pointerX - smoothX);
          smoothY += 0.15 * (pointerY - smoothY);
          cursorRef.current.style.transform = `translate3d(${Math.round(smoothX * 100) / 100}px, ${Math.round(smoothY * 100) / 100}px, 0)`;
        }
      }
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
      if (!touch) window.removeEventListener('pointermove', onPointerMove);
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

  // Animate mobile categories accordion height
  useEffect(() => {
    const content = collapseContentRef.current;
    const inner = collapseInnerRef.current;
    if (!content || !inner || innerWidth >= 768) return;
    if (categoriesOpen) {
      content.style.height = `${inner.scrollHeight}px`;
      const timer = setTimeout(() => {
        content.style.height = 'auto';
      }, 800);
      return () => clearTimeout(timer);
    } else {
      content.style.height = `${inner.scrollHeight}px`;
      const raf = requestAnimationFrame(() => {
        content.style.height = '0px';
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [categoriesOpen]);

  const scrollTo = (target: number, duration = 0.8) =>
    lenis.current?.scrollTo(target, {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration,
      easing: t => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
    });

  const selectCategory = (uid: string) => {
    setCurrentCategory(uid);
    setPageLength(uid ? 9 : 16);
    setDiscoverCursor(false);
  };

  const goToSeries = () => {
    const scrollToSeriesEl = () => {
      if (seriesRef.current) {
        const y = documentTop(seriesRef.current);
        scrollTo(y, 0.8);
      }
    };
    if (currentCategory) {
      setCurrentCategory('');
      setPageLength(16);
      requestAnimationFrame(() => {
        requestAnimationFrame(scrollToSeriesEl);
      });
    } else {
      scrollToSeriesEl();
    }
  };

  const onLoadMore = () => {
    const maxLen = currentCategory ? filteredArticles.length : nonFeaturedArticles.length;
    setPageLength(prev => Math.min(prev + 6, maxLen));
  };

  const hasMore = currentCategory
    ? filteredArticles.length > pageLength
    : nonFeaturedArticles.length > pageLength;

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
    <div ref={root} className="site press-page">
      <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <div className="press-root">
          {/* Intro & Category Filter Bar */}
          <section className="press-intro container" aria-label={t('filtersAria')}>
            <div className="press-intro-content press-grid-24">
              <div className="press-col-13 press-col-sm-12">
                <h1 className="press-h1">{pressData.title}</h1>
              </div>
              <div className="press-col-11 press-col-sm-12">
                <div className={`press-collapse${categoriesOpen ? ' is-active' : ''}`}>
                  <button
                    type="button"
                    id="press-categories-btn"
                    className="press-collapse-header"
                    aria-controls="press-categories-region"
                    aria-expanded={categoriesOpen}
                    onClick={() => setCategoriesOpen(prev => !prev)}
                  >
                    <span className="press-h4">
                      <WorkType text={t('categories')} />
                    </span>
                    <span className="press-collapse-header-icon" aria-hidden="true" />
                  </button>
                  <div
                    ref={collapseContentRef}
                    id="press-categories-region"
                    role="region"
                    aria-labelledby="press-categories-btn"
                    className="press-collapse-content"
                  >
                    <div ref={collapseInnerRef} className="press-collapse-content-inner">
                      <ul className="press-intro-list">
                        <li className="press-intro-list-item">
                          <button
                            type="button"
                            className={`press-intro-link press-h3${!currentCategory ? ' is-active' : ''}`}
                            aria-pressed={!currentCategory}
                            onClick={() => selectCategory('')}
                          >
                            <span className="press-intro-link-icon" aria-hidden="true">→</span>
                            <span className="press-intro-link-label">{t('all')}</span>
                          </button>
                        </li>
                        <li className="press-intro-list-item">
                          <button
                            type="button"
                            className="press-intro-link press-h3"
                            onClick={goToSeries}
                          >
                            <span className="press-intro-link-icon" aria-hidden="true">→</span>
                            <span className="press-intro-link-label">
                              <WorkType text={t('series')} />
                            </span>
                          </button>
                        </li>
                        {pressData.categories.map(cat => (
                          <li key={cat.uid} className="press-intro-list-item">
                            <button
                              type="button"
                              className={`press-intro-link press-h3${currentCategory === cat.uid ? ' is-active' : ''}`}
                              aria-pressed={currentCategory === cat.uid}
                              onClick={() => selectCategory(cat.uid)}
                            >
                              <span className="press-intro-link-icon" aria-hidden="true">→</span>
                              <span className="press-intro-link-label">
                                <span>
                                  <WorkType text={cat.name} />
                                </span>{' '}
                                {categoryCounts[cat.uid] ? (
                                  <small>[{categoryCounts[cat.uid]}]</small>
                                ) : null}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main Articles Feed (Filtered vs Unfiltered Editorial Layout) */}
          {currentCategory ? (
            <>
              <section className="press-featured container" aria-label={t('filteredAria')}>
                <div className="press-featured-content press-grid-3">
                  {filteredArticles.slice(0, 3).map((article, idx) => (
                    <div key={article.id} className="press-content-item">
                      <PressItem article={article} preload={idx < 3} sizes="(max-width: 767px) 92vw, 31vw" />
                    </div>
                  ))}
                </div>
              </section>
              {filteredArticles.length > 3 ? (
                <section className="press-content container press-grid-3" aria-label={t('moreFilteredAria')}>
                  {filteredArticles.slice(3, pageLength).map(article => (
                    <div key={article.id} className="press-content-item">
                      <PressItem article={article} sizes="(max-width: 767px) 92vw, 31vw" />
                    </div>
                  ))}
                </section>
              ) : null}
            </>
          ) : (
            <>
              {featuredArticles.length > 0 ? (
                <section className="press-featured container" aria-label={t('featuredAria')}>
                  <div className="press-featured-content press-grid-24">
                    {featuredArticles[0] ? (
                      <div className="press-col-13 press-col-sm-12">
                        <PressItem
                          article={featuredArticles[0]}
                          preload
                          sizes="(max-width: 767px) 92vw, 52vw"
                        />
                      </div>
                    ) : null}
                    {featuredArticles[1] ? (
                      <div className="press-col-11 press-col-sm-12">
                        <PressItem
                          article={featuredArticles[1]}
                          preload
                          sizes="(max-width: 767px) 92vw, 44vw"
                        />
                      </div>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {nonFeaturedArticles.length > 0 ? (
                <section className="press-content press-content--1 container press-grid-24" aria-label={t('recentAria')}>
                  {nonFeaturedArticles.slice(0, 5).map(article => (
                    <div key={article.id} className="press-content-item">
                      <PressItem article={article} sizes="(max-width: 767px) 92vw, 48vw" />
                    </div>
                  ))}
                </section>
              ) : null}

              {primarySeries ? (
                <PressSeries
                  ref={seriesRef}
                  series={primarySeries}
                  getScroll={getScroll}
                  onCursorChange={setDiscoverCursor}
                />
              ) : null}

              {nonFeaturedArticles.length > 5 ? (
                <section className="press-content press-content--2 container press-grid-24" aria-label={t('archiveAria')}>
                  {nonFeaturedArticles.slice(5, 10).map(article => (
                    <div key={article.id} className="press-content-item">
                      <PressItem article={article} sizes="(max-width: 767px) 92vw, 48vw" />
                    </div>
                  ))}
                </section>
              ) : null}

              {nonFeaturedArticles.length > 10 ? (
                <section className="press-content container press-grid-3" aria-label={t('moreAria')}>
                  {nonFeaturedArticles.slice(10, pageLength).map(article => (
                    <div key={article.id} className="press-content-item">
                      <PressItem article={article} sizes="(max-width: 767px) 92vw, 31vw" />
                    </div>
                  ))}
                </section>
              ) : null}
            </>
          )}

          {/* Load More Pagination */}
          {hasMore ? (
            <section className="press-more container">
              <button type="button" className="press-more-btn press-h3" onClick={onLoadMore}>
                {t('loadMore')}
              </button>
            </section>
          ) : null}

          {/* Press Contact & Media Kit CTA */}
          <section className="container" aria-label={t('contactAria')}>
            <div className="press-contact">
              <div className="press-contact-title press-h1">
                <span>{t('contactPrefix')}</span>
                <CirclesLottie className="press-contact-title-circles" white />
                <span>{t('contactSuffix')}</span>
              </div>
              <div className="press-grid-24">
                <div className="press-col-8 press-start-17 press-col-sm-12">
                  <p className="press-contact-description press-text-lg">
                    {pressData.contact.description}
                  </p>
                </div>
              </div>
              <ul className="press-contact-links">
                <li>
                  <a
                    href={pressData.contact.emailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-contact-links-item press-h1"
                  >
                    <div className="press-contact-links-item-bg" aria-hidden="true">
                      <div className="press-contact-links-item-bg-inner" />
                    </div>
                    <span className="press-contact-links-item-label">
                      <WorkType text={pressData.contact.emailLabel} />
                    </span>
                    <span className="press-contact-links-item-icon" aria-hidden="true">→</span>
                  </a>
                </li>
                <li>
                  <a
                    href={pressData.contact.pressKitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press-contact-links-item press-h1"
                  >
                    <div className="press-contact-links-item-bg" aria-hidden="true">
                      <div className="press-contact-links-item-bg-inner" />
                    </div>
                    <span className="press-contact-links-item-label">
                      <WorkType text={pressData.contact.pressKitLabel} />
                    </span>
                    <span className="press-contact-links-item-icon" aria-hidden="true">
                      <svg
                        className="press-contact-links-item-icon-download"
                        width="43"
                        height="51"
                        viewBox="0 0 43 51"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="m24.51 45 17.598-17.535-3.996-3.996-13.69 13.69V.825h-6.216V37.16L4.59 23.543.594 27.54 18.117 45H0v6h42v-6H24.51Z"
                          fill="black"
                        />
                      </svg>
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </section>
        </div>
      </main>

      {/* Custom DISCOVER Cursor for PressSeries */}
      <div
        ref={cursorRef}
        className={`press-cursor${discoverCursor ? ' is-active' : ''}`}
        aria-hidden="true"
      >
        <div className="press-cursor-circle press-h6">
          <span>{t('discover')}</span>
        </div>
      </div>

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
