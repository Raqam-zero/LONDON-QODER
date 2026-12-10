'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import WorkType from './WorkType';
import IntroGradient from './IntroGradient';
import { getLocalizedCatalogData } from '../lib/localizedData';
import { useAppLocale } from './LocaleProvider';
import projectsData from '../../public/work/projects.json';

export default function WorkIntro({ onScroll }: { onScroll: () => void }) {
  const { locale } = useAppLocale();
  const t = useTranslations('work');
  const catalog = useMemo(() => getLocalizedCatalogData(locale), [locale]);
  const lines = t.raw('introLines') as string[];

  return (
    <IntroGradient options={projectsData.workGradient} className="work-intro container" ariaLabelledBy="work-heading">
      <div className="row work-intro-row">
        <div className="col col-22 work-intro-content">
          <div className="row work-intro-row">
            <div className="col work-intro-heading">
              <h1 id="work-heading">
                {lines.map((line, index) => (
                  <span key={index} style={{ transitionDelay: `${0.5 + index * 0.1}s` }}>
                    <WorkType text={line} />
                  </span>
                ))}
              </h1>
            </div>
            <div className="col work-intro-paragraph">
              <p className="work-intro-body text">{catalog.paragraph}</p>
            </div>
          </div>
        </div>
        <div className="col col-1 offset-1 work-intro-arrow">
          <button type="button" className="work-scroll-arrow" onClick={onScroll} aria-label={t('scrollArrowAria')}>
            <Image src="/images/arrow-scroll.png" width={17} height={52.5} alt="" />
          </button>
        </div>
      </div>
    </IntroGradient>
  );
}
