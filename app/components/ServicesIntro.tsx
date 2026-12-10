'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import type { GradientOptions } from '../lib/gradient';
import IntroGradient from './IntroGradient';
import WorkType from './WorkType';

export default function ServicesIntro({
  lineOne,
  lineTwo,
  baseline,
  gradient,
  onScroll,
}: {
  lineOne: string;
  lineTwo: string;
  baseline: string;
  gradient: GradientOptions;
  onScroll: () => void;
}) {
  const t = useTranslations('services');
  return (
    <IntroGradient options={gradient} ruler className="services-intro" ariaLabelledBy="services-title">
      <div className="services-intro-container container">
        <div className="services-intro-inner">
          <h1 id="services-title" className="services-intro-title">
            <span className="services-intro-line services-intro-line--0">
              <WorkType text={lineOne} />
            </span>
            <span className="services-intro-line services-intro-line--1">
              <WorkType text={lineTwo} />
            </span>
          </h1>
        </div>
        <div className="services-intro-foot">
          <div className="row">
            <div className="col services-intro-baseline-col">
              <span className="services-intro-info small">{baseline}</span>
            </div>
          </div>
        </div>
        <button type="button" className="services-intro-scroll" onClick={onScroll} aria-label={t('scrollArrowAria')}>
          <Image src="/images/arrow-scroll.png" width={34} height={105} alt="" preload />
        </button>
      </div>
    </IntroGradient>
  );
}
