'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { forwardRef, useEffect, useRef, useState } from 'react';
import WorkType from './WorkType';

export interface SeriesVolume {
  title: string;
  url: string;
  image: {
    src: string;
    width: number;
    height: number;
  };
  imageMobile: {
    src: string;
    width: number;
    height: number;
  };
}

export interface PressSeriesData {
  id: string;
  name: string;
  date: string;
  volumes: SeriesVolume[];
}

function mapRange(inMin: number, inMax: number, outMin: number, outMax: number, val: number) {
  return ((val - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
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

const PressSeries = forwardRef<HTMLDivElement, {
  series: PressSeriesData;
  getScroll: () => number;
  onCursorChange?: (active: boolean) => void;
}>(function PressSeries({ series, getScroll, onCursorChange }, forwardedRef) {
  const localRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const currentVolRef = useRef(0);
  const [currentVolume, setCurrentVolume] = useState(0);

  const volumes = series.volumes;

  useEffect(() => {
    const container = localRef.current;
    if (!container) return;

    let offsetTop = 0;
    let stageHeight = innerHeight;
    let isMobile = innerWidth < 768;

    const measure = () => {
      offsetTop = documentTop(container);
      stageHeight = innerHeight;
      isMobile = innerWidth < 768;
    };

    const update = () => {
      const scrollVal = getScroll();
      const totalH = stageHeight * volumes.length;
      const clampedScroll = clamp(scrollVal, offsetTop - stageHeight, offsetTop + totalH - stageHeight);

      for (let e = 0; e < volumes.length; e++) {
        const card = cardRefs.current[e];
        if (!card) continue;
        const start = offsetTop + e * stageHeight;
        const end = offsetTop + (e + 1) * stageHeight;
        const z = mapRange(start, end, 0, isMobile ? 200 : 500, clampedScroll);
        let opacity = 0;
        if (clampedScroll < start) {
          opacity = clamp(mapRange(start - 2 * stageHeight, start - stageHeight, 0.5, 1, clampedScroll), 0.5, 1);
        } else {
          opacity = clamp(mapRange(start + 0.5 * stageHeight, end, 1, 0, clampedScroll), 0, 1);
        }
        const y = mapRange(offsetTop + (e - 1) * stageHeight, start, isMobile ? -45 : -50, isMobile ? 45 : 50, clampedScroll);
        card.style.transform = `translate3d(0px, ${Math.round(y * 100) / 100}px, ${Math.round(z * 100) / 100}px)`;
        card.style.opacity = `${Math.round(opacity * 1000) / 1000}`;
      }

      for (let c = 0; c < volumes.length; c++) {
        const min = offsetTop + c * stageHeight - stageHeight / 2;
        const max = offsetTop + (c + 1) * stageHeight - stageHeight / 2;
        if (scrollVal >= min && scrollVal < max) {
          if (currentVolRef.current !== c) {
            currentVolRef.current = c;
            setCurrentVolume(c);
          }
          break;
        }
      }
    };

    measure();
    update();

    let rafId = 0;
    const loop = () => {
      if (!document.hidden) update();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const onResize = () => {
      measure();
      update();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [getScroll, volumes.length]);

  const setRefs = (node: HTMLDivElement | null) => {
    localRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };

  const t = useTranslations('press');
  const activeVolume = volumes[currentVolume] ?? volumes[0];

  return (
    <section
      ref={setRefs}
      className="press-series"
      style={{ height: `calc(${volumes.length} * var(--stage-height, 100vh))` }}
      aria-label={t('seriesAria', { name: series.name })}
    >
      <div className="press-series-sticky container">
        <div className="press-series-pagination" aria-hidden="true">
          {volumes.map((_, i) => (
            <div key={i} className={`press-series-pagination-item${currentVolume === i ? ' is-active' : ''}`} />
          ))}
        </div>

        <div className="press-series-images">
          <a
            href={activeVolume.url}
            target="_blank"
            rel="noopener noreferrer"
            className="press-series-images-inner"
            aria-label={t('readVolumeAria', { vol: String(currentVolume + 1).padStart(2, '0'), title: activeVolume.title })}
            onPointerEnter={event => {
              if (event.pointerType !== 'touch') onCursorChange?.(true);
            }}
            onPointerLeave={() => onCursorChange?.(false)}
          >
            {volumes.map((vol, i) => (
              <div
                key={i}
                ref={el => {
                  cardRefs.current[i] = el;
                }}
                className="press-series-images-item"
                style={{ zIndex: volumes.length - i }}
              >
                <Image
                  src={vol.image.src}
                  width={vol.image.width}
                  height={vol.image.height}
                  alt={vol.title}
                  sizes="(max-width: 767px) 70vw, 50vw"
                  loading="eager"
                  draggable={false}
                  className="press-series-img press-series-img--desktop"
                />
                <Image
                  src={vol.imageMobile.src}
                  width={vol.imageMobile.width}
                  height={vol.imageMobile.height}
                  alt={vol.title}
                  sizes="70vw"
                  loading="eager"
                  draggable={false}
                  className="press-series-img press-series-img--mobile"
                />
              </div>
            ))}
          </a>
        </div>

        <div className="press-series-head">
          <h2 className="press-series-head-title press-h4">{t('series')}</h2>
          <h3 className="press-series-head-tag press-h4">{series.name}</h3>
        </div>

        <div className="press-series-content press-grid-24">
          <div className="press-series-titles press-col-10 press-col-sm-12">
            {volumes.map((vol, i) => {
              const stateClass = currentVolume === i ? ' is-active' : currentVolume > i ? ' is-prev' : ' is-next';
              return (
                <a
                  key={i}
                  href={vol.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`press-series-titles-item${stateClass}`}
                  tabIndex={currentVolume === i ? 0 : -1}
                  aria-hidden={currentVolume !== i}
                >
                  <span className="press-series-titles-item-index press-h6">
                    {t('vol')} {String(i + 1).padStart(2, '0')}
                  </span>
                  <h4 className="press-h2">
                    <WorkType text={vol.title} />
                  </h4>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});

export default PressSeries;
