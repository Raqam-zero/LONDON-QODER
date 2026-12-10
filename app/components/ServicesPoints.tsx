'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { isTouchOnlyDevice } from '../lib/device';
import { useEffect, useRef, useState } from 'react';

interface Pillar {
  number: string;
  title: string;
  items: string[];
}

export default function ServicesPoints({
  text,
  ctaLabel,
  pillars,
}: {
  text: string[];
  ctaLabel: string;
  pillars: Pillar[];
}) {
  const t = useTranslations('services');
  const pointsRef = useRef<HTMLDivElement>(null);
  const [appeared, setAppeared] = useState(false);

  useEffect(() => {
    const el = pointsRef.current;
    if (!el) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = isTouchOnlyDevice();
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
    <section className="services-section services-section--alt container" id="services-overview" aria-labelledby="services-eyebrow">
      <div className="services-section-inner">
        <div className="row">
          <div className="col services-col-eyebrow">
            <div id="services-eyebrow" className="services-section-info services-section-info--sticky small">
              {t('eyebrow')}
            </div>
          </div>
          <div className="col services-col-main">
            <div className="row">
              <div className="col services-intro-statement">
                <div className="services-wysiwyg h2">
                  {text.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                <Link href="/work" className="services-section-btn pill is-black">
                  <span>{ctaLabel}</span>
                  <span className="services-pill-arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
            <div ref={pointsRef} className={`services-points row${appeared ? ' is-appear' : ''}`}>
              {pillars.map((pillar, index) => (
                <div key={pillar.number} className={`col ${index === 0 ? 'services-point-col-first' : 'services-point-col-next'}`}>
                  <div className={`services-points-item${index === 0 ? ' services-points-item--first' : ''}`}>
                    <div className="services-points-head">
                      <span className="services-points-number">{pillar.number}</span>
                      <h3 className="services-points-label">{pillar.title}</h3>
                    </div>
                    <ul className="services-points-list services-h4">
                      {pillar.items.map(item => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
