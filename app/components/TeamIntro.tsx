'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import type { GradientOptions } from '../lib/gradient';
import IntroGradient from './IntroGradient';
import WorkType from './WorkType';

export default function TeamIntro({
  lineOne,
  lineTwo,
  lineThree,
  baseline,
  introText,
  gradient,
  onScroll,
}: {
  lineOne: string;
  lineTwo: string;
  lineThree: string;
  baseline: string;
  introText: string[];
  gradient: GradientOptions;
  onScroll: () => void;
}) {
  const t = useTranslations('team');
  return (
    <IntroGradient options={gradient} ruler className="team-intro" ariaLabelledBy="team-title">
      <div className="team-intro-inner">
        <h1 id="team-title" className="team-intro-title">
          <span className="team-intro-line team-intro-line--0">
            <WorkType text={lineOne} />
          </span>
          <span className="team-intro-line team-intro-line--1">
            <WorkType text={lineTwo} />
          </span>
          <span className="team-intro-line team-intro-line--2">
            <WorkType text={lineThree} />
          </span>
        </h1>
      </div>
      <div className="team-intro-foot container">
        <div className="row">
          <div className="col team-intro-baseline-col">
            <p className="team-intro-foot-info small">{baseline}</p>
          </div>
          <div className="col team-intro-foot-text">
            <div className="team-wysiwyg text">
              {introText.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
      <button type="button" className="team-intro-scroll" onClick={onScroll} aria-label={t('scrollArrowAria')}>
        <Image src="/images/arrow-scroll.png" width={34} height={105} alt="" preload />
      </button>
    </IntroGradient>
  );
}
