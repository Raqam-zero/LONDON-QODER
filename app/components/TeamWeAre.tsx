'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import WorkType from './WorkType';

interface WeAreLine {
  text: string;
  image: { src: string; width: number; height: number };
}

interface MobileImage {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
}

export default function TeamWeAre({
  lines,
  mobileImage,
  baseline,
  paragraphs,
}: {
  lines: WeAreLine[];
  mobileImage: MobileImage;
  baseline: string;
  paragraphs: string[];
}) {
  const titleRef = useRef<HTMLDivElement>(null);
  const [appeared, setAppeared] = useState(false);
  const [mobileLoaded, setMobileLoaded] = useState(false);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (reduced || touch) {
      queueMicrotask(() => setAppeared(true));
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setAppeared(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -20% 0px', threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="team-weare container">
      <div className="row is-center">
        <div className="col team-weare-title-col">
          <div ref={titleRef} className={`team-weare-title${appeared ? ' is-appear' : ''}`}>
            <div
              className="team-weare-mobile-img"
              style={{ backgroundImage: mobileImage.blurDataURL ? `url(${mobileImage.blurDataURL})` : undefined }}
            >
              <Image
                src={mobileImage.src}
                width={mobileImage.width}
                height={mobileImage.height}
                alt={mobileImage.alt}
                sizes="(max-width: 767px) 80vw, 1px"
                placeholder={mobileImage.blurDataURL ? 'blur' : 'empty'}
                blurDataURL={mobileImage.blurDataURL || undefined}
                onLoad={() => setMobileLoaded(true)}
                className={`team-photo${mobileLoaded ? ' is-loaded' : ''}`}
                loading="eager"
                draggable={false}
              />
            </div>

            {lines.map((line, index) => {
              const imageFirst = index >= 2;
              return (
                <span key={index} className={`team-weare-line team-weare-line--${index}`}>
                  {imageFirst && (
                    <Image
                      src={line.image.src}
                      width={line.image.width}
                      height={line.image.height}
                      alt=""
                      aria-hidden="true"
                      unoptimized
                      loading="eager"
                      draggable={false}
                    />
                  )}
                  <span>
                    <WorkType text={line.text} />
                  </span>
                  {!imageFirst && (
                    <Image
                      src={line.image.src}
                      width={line.image.width}
                      height={line.image.height}
                      alt=""
                      aria-hidden="true"
                      unoptimized
                      loading="eager"
                      draggable={false}
                    />
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="row">
        <div className="col team-weare-foot-col">
          <div className="team-weare-foot">
            <div className="row">
              <div className="col team-weare-baseline-col">
                <span className="team-weare-baseline small">{baseline}</span>
              </div>
              <div className="col team-weare-copy-col">
                <div className="team-section-bold team-wysiwyg text">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
