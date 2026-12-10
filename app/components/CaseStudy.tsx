'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import Lenis from 'lenis';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CaseStudyProject } from '../lib/caseStudies';
import { formatProjectDate } from '../lib/caseStudies';
import { getLocalizedProject, getLocalizedProjects } from '../lib/localizedData';
import { useAppLocale } from './LocaleProvider';
import Navigation from './Navigation';
import Footer from './Footer';
import IntroGradient from './IntroGradient';
import WorkType from './WorkType';
import RelatedProjects from './RelatedProjects';
import { AudioPlayer, AutoplayVideo, ProjectGallery, RevealImage, RichText, VimeoEmbed } from './ProjectMedia';

export default function CaseStudy({ project: baseProject, related: baseRelated }: { project: CaseStudyProject; related: CaseStudyProject[] }) {
  const { locale } = useAppLocale();
  const t = useTranslations('caseStudy');
  const tCookie = useTranslations('cookie');
  const project = useMemo(() => getLocalizedProject(baseProject, locale), [baseProject, locale]);
  const related = useMemo(() => getLocalizedProjects(baseRelated, locale), [baseRelated, locale]);
  const rootRef = useRef<HTMLDivElement>(null);
  const stickyWrapRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const openedScroll = useRef(0);
  const [ready, setReady] = useState(false);
  const [cookies, setCookies] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  useEffect(() => {
    const element = rootRef.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touch = isTouchOnlyDevice();
    element.classList.add(touch ? 'is-touch' : 'is-pointer');
    let cancelled = false;
    let height = innerHeight, width = innerWidth;
    element.style.setProperty('--stage-height', `${height}px`);
    const instance = new Lenis({ smoothWheel: !reduced.matches });
    lenisRef.current = instance;

    const onScroll = () => {
      const scroll = touch ? scrollY : instance.animatedScroll;
      const visible = innerWidth < 768 || scrollY > innerHeight / 2;
      setMenuVisible(visible);
      if (innerWidth >= 768 && Math.abs(scrollY - openedScroll.current) > innerHeight / 2) setMenuOpen(false);
      if (!touch && !reduced.matches) {
        const footer = element.querySelector<HTMLElement>('.footer');
        const inner = element.querySelector<HTMLElement>('.footer-inner');
        if (footer && inner) {
          const y = Math.min(0, .5 * (scroll - footer.offsetTop + innerHeight - inner.offsetHeight));
          inner.style.transform = `translate3d(0,${Math.round(y * 100) / 100}px,0)`;
        }
        if (playerRef.current && stickyWrapRef.current && innerWidth > 979) {
          const wrapHeight = stickyWrapRef.current.offsetHeight;
          const playerHeight = playerRef.current.offsetHeight;
          const maxShift = Math.max(0, wrapHeight - playerHeight - (height - 54) + 96);
          const shift = Math.max(0, Math.min(scroll, maxShift));
          playerRef.current.style.transform = `translate3d(0,${Math.round(shift * 100) / 100}px,0)`;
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
        playerRef.current?.style.removeProperty('transform');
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
      lenisRef.current = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', motionChange);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const selector = menuVisible ? '.menu-panel a' : '.site-header .header-inner a';
    rootRef.current!.querySelector<HTMLElement>(selector)?.focus();
    const onKey = (event: KeyboardEvent) => {
      const control = rootRef.current!.querySelector<HTMLButtonElement>(menuVisible ? '.menu-button' : '.work-header-toggle')!;
      if (event.key === 'Escape') { setMenuOpen(false); control.focus(); }
      if (event.key === 'Tab') {
        const items = [...rootRef.current!.querySelectorAll<HTMLElement>(selector), control];
        const index = items.indexOf(document.activeElement as HTMLElement);
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)!.focus(); }
        else if (!event.shiftKey && index === items.length - 1) { event.preventDefault(); items[0].focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, menuVisible]);

  const scrollTo = (target: number, duration = 1.2) =>
    lenisRef.current?.scrollTo(target, {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration,
      easing: t => (t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
    });

  const toggleMenu = () => { openedScroll.current = scrollY; setMenuOpen(v => !v); };
  const closeMenu = () => {
    setMenuOpen(false);
    rootRef.current?.querySelector<HTMLButtonElement>(menuVisible ? '.menu-button' : '.work-header-toggle')?.focus();
  };
  const acceptCookies = () => { localStorage.setItem('monopo-cookie-accepted', 'yes'); setCookies(false); };

  const accent = project.color || '#FFFFFF';

  return (
    <div ref={rootRef} className="site project-page">
      <Navigation compact backHref="/work" open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu} />
      <main>
        <div ref={stickyWrapRef} className="project-sticky-wrap">
          <IntroGradient options={project.gradient} className="project-intro" ariaLabelledBy="project-heading">
            <div className="project-intro-head container">
              <div className="row project-intro-head-row">
                <div className="col project-intro-title">
                  <h1 id="project-heading" className="h2"><WorkType text={project.title} /></h1>
                </div>
                <div className="col project-intro-live">
                  {project.liveUrl && (
                    <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="pill">
                      <span>{t('seeLive')}</span>
                      <span>↗</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="project-intro-inner">
              <div className="project-intro-left">
                <div className="row">
                  <div className="col project-meta-col">
                    {project.client && (
                      <div className="project-info">
                        <h2 className="micro project-info-heading" style={{ color: accent }}>{t('client')}</h2>
                        <ul className="project-info-list small"><li>{project.client}</li></ul>
                      </div>
                    )}
                    {project.roles.length > 0 && (
                      <div className="project-info">
                        <h2 className="micro project-info-heading" style={{ color: accent }}>{t('role')}</h2>
                        <ul className="project-info-list small">{project.roles.map((role, idx) => <li key={idx}>{role}</li>)}</ul>
                      </div>
                    )}
                  </div>
                  <div className="col project-meta-col">
                    {project.deliverables.length > 0 && (
                      <div className="project-info">
                        <h2 className="micro project-info-heading" style={{ color: accent }}>{t('deliverables')}</h2>
                        <ul className="project-info-list small">{project.deliverables.map((item, idx) => <li key={idx}>{item}</li>)}</ul>
                      </div>
                    )}
                    {project.date && (
                      <div className="project-info">
                        <h2 className="micro project-info-heading" style={{ color: accent }}>{t('date')}</h2>
                        <ul className="project-info-list small"><li>{formatProjectDate(project.date, locale)}</li></ul>
                      </div>
                    )}
                    {project.recognitions.length > 0 && (
                      <div className="project-info">
                        <h2 className="micro project-info-heading" style={{ color: accent }}>{t('recognitions')}</h2>
                        <ul className="project-info-list small">
                          {project.recognitions.map((rec, idx) => (
                            <li key={idx}>
                              {rec.url ? <a href={rec.url} target="_blank" rel="noopener noreferrer">{rec.label}</a> : <span>{rec.label}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="project-intro-right">
                {project.cover && (
                  <RevealImage
                    image={project.cover}
                    className="project-cover-frame"
                    sizes="(max-width: 979px) 100vw, 69vw"
                    preload
                  />
                )}
              </div>
            </div>
          </IntroGradient>

          {(project.introLeft.length > 0 || project.introRight.length > 0) && (
            <section className="project-subintro container" aria-label={t('overviewAria')}>
              <div className="row">
                {project.introLeft.length > 0 && (
                  <div className="col project-subintro-left">
                    <RichText blocks={project.introLeft} className="project-subintro-body h5" />
                  </div>
                )}
                {project.introRight.length > 0 && (
                  <div className="col project-subintro-right">
                    <RichText blocks={project.introRight} className="project-subintro-body h5" />
                  </div>
                )}
              </div>
            </section>
          )}

          {project.slices.map((slice, index) => {
            if (slice.type === 'full-width_image') {
              return (
                <section key={index} className="project-slice project-fullwidth">
                  {slice.items.map((item, idx) => (
                    <div key={idx} className="project-fullwidth-item">
                      {item.video ? (
                        <AutoplayVideo src={item.video} poster={item.image} ratio={56.25} sizes="100vw" />
                      ) : item.image ? (
                        <RevealImage image={item.image} reveal={item.reveal} ratio={item.ratio} sizes="100vw" />
                      ) : null}
                    </div>
                  ))}
                </section>
              );
            }
            if (slice.type === 'text') {
              const hasHeading = Boolean(slice.subtitle && slice.title);
              const hasEither = Boolean(slice.subtitle || slice.title);
              return (
                <section key={index} className="project-slice project-text container">
                  <div className="row">
                    {hasHeading && (
                      <div className="col project-text-head">
                        <h2 className="micro project-text-label" style={{ color: accent }}>
                          {slice.index && <span className="project-text-index">/{slice.index}</span>}
                          <span>{slice.subtitle}</span>
                        </h2>
                        <h3 className="h5 project-text-heading">{slice.title}</h3>
                      </div>
                    )}
                    <div className={`col project-text-body${hasEither ? '' : ' is-solo'}`}>
                      <RichText blocks={slice.paragraphs} className="text" />
                    </div>
                  </div>
                </section>
              );
            }
            if (slice.type === 'in-margin_image') {
              return (
                <section key={index} className="project-slice project-inmargin container">
                  {slice.items.map((item, idx) => (
                    <div key={idx} className="row project-inmargin-item">
                      <div className="col project-wide-col">
                        {item.video ? (
                          <AutoplayVideo src={item.video} poster={item.image} ratio={56.25} sizes="(max-width: 767px) 93vw, 84vw" />
                        ) : item.image ? (
                          <RevealImage image={item.image} reveal={item.reveal} ratio={item.ratio} sizes="(max-width: 767px) 93vw, 84vw" />
                        ) : null}
                      </div>
                    </div>
                  ))}
                </section>
              );
            }
            if (slice.type === 'two_columns') {
              return (
                <section key={index} className="project-slice project-twocolumns container">
                  {slice.items.map((item, idx) => (
                    <div key={idx} className="row project-twocol-row">
                      <div className="col project-twocol-left">
                        {item.leftVideo ? (
                          <AutoplayVideo src={item.leftVideo} poster={item.leftImage} ratio={item.leftRatio} sizes="(max-width: 767px) 47vw, 42vw" />
                        ) : item.leftImage ? (
                          <RevealImage image={item.leftImage} ratio={item.leftRatio} sizes="(max-width: 767px) 47vw, 42vw" />
                        ) : null}
                      </div>
                      <div className="col project-twocol-right">
                        {item.rightVideo ? (
                          <AutoplayVideo src={item.rightVideo} poster={item.rightImage} ratio={item.rightRatio} sizes="(max-width: 767px) 47vw, 42vw" />
                        ) : item.rightImage ? (
                          <RevealImage image={item.rightImage} ratio={item.rightRatio} sizes="(max-width: 767px) 47vw, 42vw" />
                        ) : null}
                      </div>
                    </div>
                  ))}
                </section>
              );
            }
            if (slice.type === 'video' && slice.videoId) {
              return (
                <section key={index} className="project-slice project-video container">
                  <div className="row">
                    <div className="col project-wide-col">
                      <VimeoEmbed videoId={slice.videoId} poster={slice.poster} />
                    </div>
                  </div>
                </section>
              );
            }
            if (slice.type === 'gallery' && slice.items.length > 0) {
              return (
                <section key={index} className="project-slice project-gallery-section container">
                  <div className="row">
                    <div className="col project-wide-col">
                      <ProjectGallery items={slice.items} />
                    </div>
                  </div>
                </section>
              );
            }
            return null;
          })}

          {project.audio && <AudioPlayer src={project.audio} color={accent} playerRef={playerRef} />}
        </div>

        <IntroGradient options={project.gradient} className="project-credits container" ariaLabelledBy="credits-heading">
          <div className="project-credits-inner">
            <div className="row">
              <div className="col project-credits-team">
                <h2 id="credits-heading" className="micro project-credits-label" style={{ color: accent }}>{t('credits')}</h2>
              </div>
            </div>
            <div className="row">
              <div className="col project-credits-team">
                <h3 className="h5 project-credits-heading">{t('theTeam')}</h3>
                <ul className="project-credits-list text">
                  {project.team.map((member, idx) => (
                    <li key={idx}>{member.role}: {member.name}</li>
                  ))}
                </ul>
              </div>
              {project.partners.length > 0 && (
                <div className="col project-credits-partners">
                  <h3 className="h5 project-credits-heading">{t('partners')}</h3>
                  <ul className="project-credits-list text">
                    {project.partners.map((partner, idx) => (
                      <li key={idx}>{partner.role}: {partner.name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </IntroGradient>

        <RelatedProjects projects={related} />
      </main>
      <Footer onTop={() => scrollTo(0, 1.2)} />
      <div className={`cookie-banner${cookies ? ' is-active' : ''}`} role="region" aria-label={tCookie('ariaLabel')} inert={!cookies}>
        <div className="cookie-inner text">
          <p>{tCookie('text')}<br /><a href="https://monopolondon.cdn.prismic.io/monopolondon/15c780b4-65bd-44e6-affe-2c90529c046c_Cookie-Policy-monopo.london.pdf" target="_blank" rel="noopener noreferrer">{tCookie('learnMore')}</a></p>
          <button type="button" className="pill" onClick={acceptCookies}><span>{tCookie('accept')}</span></button>
        </div>
      </div>
      <div className={`preloader${ready ? ' is-finished' : ''}`} aria-hidden="true">
        <Image src="/images/monopo-logo.svg" alt="" width={158} height={27.81} unoptimized preload />
      </div>
    </div>
  );
}
