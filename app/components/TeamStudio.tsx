'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import WorkType from './WorkType';

interface GalleryImage {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
}

const padIndex = (n: number) => (n < 10 ? `0${n}` : String(n));

export default function TeamStudio({
  title,
  gallery,
  onCursorDirection,
}: {
  title: string;
  gallery: GalleryImage[];
  onCursorDirection: (direction: 'prev' | 'next' | null) => void;
}) {
  const t = useTranslations('team');
  const [currentIndex, setCurrentIndex] = useState(0);
  const total = gallery.length;

  const goPrev = () => setCurrentIndex(prev => (prev - 1 + total) % total);
  const goNext = () => setCurrentIndex(prev => (prev + 1) % total);

  return (
    <section className="team-section container" aria-labelledby="team-studio-title">
      <div className="team-section-inner">
        <div className="row">
          <div className="col team-col-eyebrow">
            <span className="team-section-info text">
              {t('studioLifeLine1')}
              <br />
              {t('studioLifeLine2')}
            </span>
          </div>
          <div className="col team-studio-title-col">
            <h2 id="team-studio-title" className="team-section-title h2">
              <WorkType text={title} />
            </h2>
          </div>
          <div className="col team-studio-gallery-col">
            <div className="team-gallery" onPointerLeave={() => onCursorDirection(null)}>
              <div className="team-gallery-content">
                {gallery.map((item, index) => (
                  <div
                    key={item.src}
                    className={`team-gallery-slide${index === currentIndex ? ' is-active' : ''}`}
                    style={{ backgroundImage: item.blurDataURL ? `url(${item.blurDataURL})` : undefined }}
                  >
                    <Image
                      src={item.src}
                      width={item.width}
                      height={item.height}
                      alt={item.alt}
                      sizes="(max-width: 767px) 93vw, 58vw"
                      placeholder={item.blurDataURL ? 'blur' : 'empty'}
                      blurDataURL={item.blurDataURL || undefined}
                      className="team-gallery-img"
                      draggable={false}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="team-gallery-zone team-gallery-zone--prev"
                  onClick={goPrev}
                  onPointerEnter={() => onCursorDirection('prev')}
                  onPointerLeave={() => onCursorDirection(null)}
                  aria-label={t('previousPhoto')}
                />
                <button
                  type="button"
                  className="team-gallery-zone team-gallery-zone--next"
                  onClick={goNext}
                  onPointerEnter={() => onCursorDirection('next')}
                  onPointerLeave={() => onCursorDirection(null)}
                  aria-label={t('nextPhoto')}
                />
              </div>
              <div className="team-gallery-legend small" aria-live="polite">
                <span>{padIndex(currentIndex + 1)}</span> / <span>{padIndex(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
