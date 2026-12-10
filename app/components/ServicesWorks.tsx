'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import type baseCatalog from '../../public/work/catalog.json';
import { getLocalizedCatalogData } from '../lib/localizedData';
import { useAppLocale } from './LocaleProvider';
import CircleBrush from './CircleBrush';
import WorkType from './WorkType';

type CatalogProject = (typeof baseCatalog.projects)[number];

function RecentWorkCard({
  project,
  index,
  categories,
}: {
  project: CatalogProject;
  index: number;
  categories: (typeof baseCatalog.categories);
}) {
  const [loaded, setLoaded] = useState(false);
  const imageBox = useRef<HTMLDivElement>(null);

  return (
    <Link
      href={`/work/${project.uid}`}
      className={`col services-works-item${index > 0 ? ' is-offset' : ''}`}
      draggable={false}
    >
      <div
        ref={imageBox}
        className="services-works-item-img"
        style={{ backgroundImage: `url(${project.image.blurDataURL})` }}
      >
        <Image
          src={project.image.src}
          width={project.image.width}
          height={project.image.height}
          alt={project.title}
          sizes="(max-width: 767px) 75vw, (max-width: 979px) 30vw, 24vw"
          placeholder="blur"
          blurDataURL={project.image.blurDataURL}
          onLoad={() => setLoaded(true)}
          className={`services-works-cover${loaded ? ' is-loaded' : ''}`}
          draggable={false}
        />
        {project.reveal?.src ? (
          <CircleBrush containerRef={imageBox} revealSrc={project.reveal.src} />
        ) : null}
      </div>
      <div className="services-works-item-info">
        <ul className="services-works-categories micro">
          {project.categories.map(uid => (
            <li key={uid}>{categories.find(category => category.uid === uid)?.name ?? uid}</li>
          ))}
        </ul>
        <h3 className="services-works-item-title services-h4">
          <WorkType text={project.title} />
        </h3>
      </div>
    </Link>
  );
}

export default function ServicesWorks() {
  const { locale } = useAppLocale();
  const t = useTranslations('services');
  const catalog = useMemo(() => getLocalizedCatalogData(locale), [locale]);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef({ active: false, moved: false, startX: 0, startScroll: 0 });
  const recentProjects = catalog.projects.slice(0, 3);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 768 || event.pointerType === 'touch') return;
    const slider = sliderRef.current;
    if (!slider) return;
    dragState.current = { active: true, moved: false, startX: event.pageX, startScroll: slider.scrollLeft };
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const slider = sliderRef.current;
    if (!slider) return;
    const delta = event.pageX - dragState.current.startX;
    if (Math.abs(delta) > 10) dragState.current.moved = true;
    slider.scrollLeft = dragState.current.startScroll - delta;
  };

  const onPointerEnd = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setDragging(false);
  };

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      dragState.current.moved = false;
    }
  };

  return (
    <section className="services-works container" aria-labelledby="services-recent-work">
      <div className="row is-center">
        <div className="col services-works-wrap">
          <div className="services-works-head">
            <div className="row is-middle">
              <div className="col services-works-head-left">
                <h2 className="text">{t('whatWeCouldDo')}</h2>
                <h3 id="services-recent-work" className="services-works-title h2">
                  <WorkType text={t('recentWork')} />
                </h3>
              </div>
              <div className="col services-works-head-right">
                <Link href="/work" className="services-works-btn pill is-black">
                  <span>{t('discoverAll')}</span>
                  <span className="services-pill-arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>

          <div
            ref={sliderRef}
            className={`services-works-content row${dragging ? ' is-drag' : ''}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerLeave={onPointerEnd}
            onClickCapture={onClickCapture}
          >
            {recentProjects.map((project, index) => (
              <RecentWorkCard key={project.uid} project={project} index={index} categories={catalog.categories} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
