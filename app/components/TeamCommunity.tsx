'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import WorkType from './WorkType';

export default function TeamCommunity({
  title,
  paragraphs,
  list,
  image,
}: {
  title: string;
  paragraphs: string[];
  list: string[];
  image: {
    src: string;
    width: number;
    height: number;
    blurDataURL: string;
    alt: string;
  };
}) {
  const tNav = useTranslations('nav');
  const [loaded, setLoaded] = useState(false);

  return (
    <section className="team-section container" aria-labelledby="team-community-title">
      <div className="team-section-inner">
        <div className="row">
          <div className="col team-col-eyebrow">
            <span className="team-section-info text">
              {tNav('cities.london')}
              <br />
              {tNav('cities.tokyo')}
              <br />
              {tNav('cities.newYork')}
            </span>
          </div>
          <div className="col team-col-founders-body">
            <h2 id="team-community-title" className="team-section-title h2">
              <WorkType text={title} />
            </h2>
            <div className="row">
              <div className="col team-community-text-col">
                <div className="team-wysiwyg text">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>
              <div className="col team-community-list-col">
                <ul className="team-section-bold team-section-columns text">
                  {list.map((label, index) => (
                    <li key={index}>{label}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="col team-tokyo-img-col">
            <div
              className="team-section-img"
              style={{
                aspectRatio: `${image.width} / ${image.height}`,
                backgroundImage: image.blurDataURL ? `url(${image.blurDataURL})` : undefined,
              }}
            >
              <Image
                src={image.src}
                width={image.width}
                height={image.height}
                alt={image.alt}
                sizes="(max-width: 767px) 93vw, 42vw"
                placeholder={image.blurDataURL ? 'blur' : 'empty'}
                blurDataURL={image.blurDataURL || undefined}
                onLoad={() => setLoaded(true)}
                className={`team-photo${loaded ? ' is-loaded' : ''}`}
                draggable={false}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
