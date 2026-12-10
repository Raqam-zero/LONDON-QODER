'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import CircleBrush from './CircleBrush';

export interface PressArticle {
  id: string;
  date: string;
  category: {
    uid: string;
    name: string;
  };
  title: string;
  url: string;
  image: {
    src: string;
    width: number;
    height: number;
  };
  imageReveal: {
    src: string;
    width: number;
    height: number;
  };
}

function formatPressDate(isoDate: string) {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export default function PressItem({
  article,
  preload = false,
  sizes = '(max-width: 767px) 92vw, 48vw',
}: {
  article: PressArticle;
  preload?: boolean;
  sizes?: string;
}) {
  const t = useTranslations('press');
  const maskRef = useRef<HTMLDivElement>(null);

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="press-item"
    >
      <div className="press-item-head press-text-sm">
        <span>{article.category.name}</span>
        <span>{formatPressDate(article.date)}</span>
      </div>
      <div ref={maskRef} className="press-circle-mask press-item-img">
        <Image
          src={article.image.src}
          width={article.image.width}
          height={article.image.height}
          alt={article.title}
          sizes={sizes}
          preload={preload}
          loading={preload ? undefined : 'eager'}
          draggable={false}
          className="press-circle-img"
        />
        {article.imageReveal?.src ? (
          <CircleBrush
            containerRef={maskRef}
            revealSrc={article.imageReveal.src}
            className="press-circle-canvas"
          />
        ) : null}
      </div>
      <div className="press-item-foot">
        <div className="press-h4">{article.title}</div>
        <div className="press-item-foot-btn">
          <span className="press-item-foot-icon" aria-hidden="true" />
          <span className="press-item-foot-label">{t('readMore')}</span>
        </div>
      </div>
    </a>
  );
}
