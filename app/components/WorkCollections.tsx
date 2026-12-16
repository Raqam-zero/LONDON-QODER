'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLocalizedCatalogData } from '../lib/localizedData';
import { useAppLocale } from './LocaleProvider';
import WorkCard from './WorkCard';
import WorkType from './WorkType';

export default function WorkCollections() {
  const { locale } = useAppLocale();
  const t = useTranslations('work');
  const catalog = useMemo(() => getLocalizedCatalogData(locale), [locale]);
  const [current, setCurrent] = useState(0);
  const [title, setTitle] = useState(0);
  const [oldTitle, setOldTitle] = useState(-1);
  const [changing, setChanging] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slider = useRef<HTMLDivElement>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const next = () => {
    if (changing) return;
    const index = (current + 1) % catalog.collections.length;
    setChanging(true); setOldTitle(current); setTitle(index);
    timer.current = setTimeout(() => { setCurrent(index); setChanging(false); setOldTitle(-1); slider.current!.scrollLeft = 0; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600);
  };
  if (catalog.collections.length === 0) return null;
  return (
    <section className="work-collections container" aria-label={t('collectionsAria')}>
      <div className="row work-collections-row">
        <div className="col work-collection-column">
          <div className="work-collection-head">
            <div className="work-collection-titles">
              <span className="text work-collection-subtitle">
                {catalog.collections.map((collection, index) => (
                  <span
                    key={index}
                    className={`work-collection-subtitle-item${index === title ? ' is-active' : index === oldTitle ? ' is-out' : ''}`}
                    aria-hidden={index !== title}
                  >
                    {collection.subtitle}
                  </span>
                ))}
              </span>
              <h2 className="h2" aria-live="polite">
                {catalog.collections.map((collection, index) => (
                  <span
                    key={index}
                    className={`work-collection-title${index === title ? ' is-active' : index === oldTitle ? ' is-out' : ''}`}
                    aria-hidden={index !== title}
                  >
                    <WorkType text={collection.title} />
                  </span>
                ))}
              </h2>
            </div>
            <button
              type="button"
              className="work-collection-refresh"
              onClick={next}
              aria-label={t('discoverMoreCollectionsAria')}
              disabled={changing}
            >
              <span className="work-refresh-label small">
                {t('refreshLine1')}
                <br />
                {t('refreshLine2')}
              </span>
              <span className="work-refresh-icon">
                <Image src="/work/refresh.svg" width={24} height={28} alt="" unoptimized />
              </span>
            </button>
          </div>
          <div
            className={`row work-collection-slider${changing ? ' is-changing' : ''}`}
            ref={slider}
            tabIndex={0}
            role="region"
            aria-label={t('collectionProjectsAria', { title: catalog.collections[current].title })}
          >
            {catalog.collections[current].projects.map((uid, index) => (
              <WorkCard
                key={`${current}-${uid}`}
                collection
                index={index}
                hidden={changing}
                project={catalog.projects.find(project => project.uid === uid)!}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
