'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type baseCatalog from '../../public/work/catalog.json';
import { getLocalizedCatalogData } from '../lib/localizedData';
import { useAppLocale } from './LocaleProvider';
import CircleBrush from './CircleBrush';
import WorkType from './WorkType';

export default function WorkCard({
  project,
  collection = false,
  index = 0,
  hidden = false,
}: {
  project: (typeof baseCatalog.projects)[number];
  collection?: boolean;
  index?: number;
  hidden?: boolean;
}) {
  const { locale } = useAppLocale();
  const catalog = useMemo(() => getLocalizedCatalogData(locale), [locale]);
  const [loaded, setLoaded] = useState(false);
  const imageBox = useRef<HTMLDivElement>(null);
  const sizes = collection
    ? '(max-width: 767px) 70vw, (max-width: 979px) 29vw, 24vw'
    : '(max-width: 767px) 93vw, 31vw';
  const cardStyle = collection
    ? ({ animationDelay: `${index * 0.1}s`, '--i': index } as CSSProperties)
    : undefined;

  return (
    <Link
      href={`/work/${project.uid}`}
      className={`work-card${collection ? ' is-collection' : ''}${hidden ? ' is-hidden' : ''}`}
      data-project={project.uid}
      draggable={false}
      style={cardStyle}
    >
      <div className="work-card-inner">
        <div
          className="work-card-image"
          ref={imageBox}
          style={{ backgroundImage: `url(${project.image.blurDataURL})` }}
        >
          <Image
            className={`work-cover${loaded ? ' is-loaded' : ''}`}
            onLoad={() => setLoaded(true)}
            src={project.image.src}
            width={project.image.width}
            height={project.image.height}
            alt={project.title}
            sizes={sizes}
            placeholder="blur"
            blurDataURL={project.image.blurDataURL}
            draggable={false}
          />
          {project.reveal?.src ? (
            <CircleBrush containerRef={imageBox} revealSrc={project.reveal.src} />
          ) : null}
        </div>
        <div className="work-card-info">
          <ul className="work-card-categories micro">
            {project.categories.map(uid => (
              <li key={uid}>{catalog.categories.find(category => category.uid === uid)?.name ?? uid}</li>
            ))}
          </ul>
          <h3>
            <WorkType text={project.title} />
          </h3>
        </div>
      </div>
    </Link>
  );
}
