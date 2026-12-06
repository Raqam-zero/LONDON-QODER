'use client';

import Image from 'next/image';
import { useState } from 'react';
import WorkType from './WorkType';

interface FoundersImage {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
}

export default function TeamFounders({
  id,
  date,
  title,
  names,
  paragraphs,
  image,
  variant,
}: {
  id: string;
  date: string;
  title: string;
  names: string[];
  paragraphs: string[];
  image: FoundersImage;
  variant: 'tokyo' | 'london';
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <section className="team-section container" aria-labelledby={id}>
      <div className="team-section-inner">
        <div className="row">
          <div className="col team-col-eyebrow">
            <span className="team-section-info text">{date}</span>
          </div>
          <div className="col team-col-founders-body">
            <h2 id={id} className="team-section-title h2">
              <WorkType text={title} />
            </h2>
            <div className="row">
              <div className="col team-founders-names-col">
                <ul className="team-founders-names text">
                  {names.map((name, index) => (
                    <li key={index}>{name}</li>
                  ))}
                </ul>
              </div>
              <div className="col team-founders-text-col">
                <div className="team-section-bold team-wysiwyg text">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className={`col ${variant === 'tokyo' ? 'team-tokyo-img-col' : 'team-london-img-col'}`}>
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
                sizes={variant === 'tokyo' ? '(max-width: 767px) 93vw, 42vw' : '(max-width: 767px) 93vw, 30vw'}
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
