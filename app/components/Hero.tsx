'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

export default function Hero({ onScroll }: { onScroll: () => void }) {
  const t = useTranslations('hero');
  return (
    <section className="hero" aria-label={t('ariaLabel')}>
      <div className="hero-inner container">
        <h1 className="hero-title">
          <span>{t('line1')}</span>
          <span>{t('line2')}</span>
          <span>{t('line3')}</span>
        </h1>
        <div className="hero-foot">
          <div className="row">
            <div className="col col-6 hero-circles">
              <Image src="/images/footer-circles.svg" alt="" width={36} height={18} unoptimized />
            </div>
            <div className="col col-16 hero-manifesto">
              <div className="manifesto">
                <div className="manifesto-item">
                  <strong>{t('manifesto1Strong')}</strong>
                  <span>{t('manifesto1Span')}</span>
                </div>
                <div className="manifesto-item">
                  <strong>{t('manifesto2Strong')}</strong>
                  <span>{t('manifesto2Span')}</span>
                </div>
                <div className="manifesto-item">
                  <strong>{t('manifesto3Strong')}</strong>
                  <span>{t('manifesto3Span')}</span>
                </div>
              </div>
            </div>
            <div className="col col-2 hero-arrow">
              <button className="scroll-arrow" onClick={onScroll} aria-label={t('scrollArrowAria')}>
                <Image src="/images/arrow-scroll.png" alt="" width={34} height={105} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
