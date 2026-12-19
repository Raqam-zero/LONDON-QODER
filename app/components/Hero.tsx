'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { RobotExpression } from './RobotHero3D';

const RobotHero3D = dynamic(() => import('./RobotHero3D'), { ssr: false });

const HERO_EXPRESSIONS: RobotExpression[] = [
  'happy',
  'proud',
  'laughing',
  'surprised',
  'confused',
];

export default function Hero({ onScroll }: { onScroll: () => void }) {
  const t = useTranslations('hero');
  const [expressionIndex, setExpressionIndex] = useState(0);
  const expression = HERO_EXPRESSIONS[expressionIndex];

  const cycleExpression = () => {
    setExpressionIndex(current => (current + 1) % HERO_EXPRESSIONS.length);
  };

  return (
    <section className="hero" aria-label={t('ariaLabel')}>
      <div className="hero-inner container">
        <div className="hero-headline">
          <h1 className="hero-tagline">
            <span>{t('line1')}</span>{' '}
            <span>{t('line2')}</span>{' '}
            <span className="hero-tagline-accent">{t('line3')}</span>
          </h1>
        </div>

        <div className="hero-robot-stage">
          <div className="hero-robot-aura" aria-hidden="true" />
          <div className="hero-robot-canvas">
            <RobotHero3D expression={expression} trackMouse scale={1} framing="bust" />
          </div>
          <button
            type="button"
            className="hero-robot-trigger"
            onClick={cycleExpression}
            aria-label={`Robot expression: ${expression}. Click to switch expression`}
          />
        </div>

        <div className="hero-foot">
          <div className="row">
            <div className="col col-6 hero-circles">
              <Image src="/images/raqam-zero-mark.png" alt="RAQAM ZERO" width={34} height={34} unoptimized />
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
              <button type="button" className="scroll-arrow" onClick={onScroll} aria-label={t('scrollArrowAria')}>
                <Image src="/images/arrow-scroll.png" alt="" width={34} height={105} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
