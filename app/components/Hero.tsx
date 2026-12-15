'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { RobotExpression } from './RobotHero3D';

const RobotHero3D = dynamic(() => import('./RobotHero3D'), { ssr: false });

const HERO_EXPRESSIONS: RobotExpression[] = [
  'happy',
  'excited',
  'proud',
  'laughing',
  'surprised',
  'confused',
];

const TICKER_LOCALES: Record<string, string> = {
  en: 'en-GB',
  ar: 'ar-EG',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

function useLondonTicker() {
  const locale = useLocale();
  const [clock, setClock] = useState('-- : -- : --');
  useEffect(() => {
    const fmtLocale = TICKER_LOCALES[locale] ?? 'en-GB';
    const update = () => {
      const parts = new Intl.DateTimeFormat(fmtLocale, {
        timeZone: 'Europe/London',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const h = parts.find(p => p.type === 'hour')?.value ?? '00';
      const m = parts.find(p => p.type === 'minute')?.value ?? '00';
      const s = parts.find(p => p.type === 'second')?.value ?? '00';
      setClock(`${h} : ${m} : ${s}`);
    };
    queueMicrotask(update);
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [locale]);
  return clock;
}

export default function Hero({ onScroll }: { onScroll: () => void }) {
  const t = useTranslations('hero');
  const tNav = useTranslations('nav');
  const tShowcase = useTranslations('showcase');
  const [expressionIndex, setExpressionIndex] = useState(0);
  const expression = HERO_EXPRESSIONS[expressionIndex];
  const londonTicker = useLondonTicker();

  const cycleExpression = () => {
    setExpressionIndex(current => (current + 1) % HERO_EXPRESSIONS.length);
  };

  return (
    <section className="hero hero--fuzz" aria-label={t('ariaLabel')}>
      <div className="hero-inner container">
        {/* Full-bleed Fuzzpro-style centered 3D robot centerpiece */}
        <div className="hero-robot-stage">
          <div className="hero-robot-aura" aria-hidden="true" />
          <div className="hero-robot-canvas">
            <RobotHero3D expression={expression} trackMouse scale={1.06} />
          </div>
          <button
            type="button"
            className="hero-robot-trigger"
            onClick={cycleExpression}
            aria-label={`Robot expression: ${expression}. Click to switch expression`}
          />
        </div>

        {/* Bottom-corner Fuzzpro editorial overlay framing the centered 3D robot */}
        <div className="hero-fuzz-overlay">
          <div className="hero-corner-left">
            <div className="hero-status-row">
              <span className="hero-status-badge micro">
                <span className="fuzz-accent-dot" aria-hidden="true" />
                <span>{t('manifesto1Strong')} · {t('manifesto1Span')}</span>
              </span>
              <div className="hero-mood-bar" role="group" aria-label="Robot expressions">
                {HERO_EXPRESSIONS.map((item, idx) => (
                  <button
                    key={item}
                    type="button"
                    className={`hero-mood-dot${idx === expressionIndex ? ' is-active' : ''}`}
                    aria-label={item}
                    aria-pressed={idx === expressionIndex}
                    onClick={() => setExpressionIndex(idx)}
                  />
                ))}
              </div>
            </div>

            <h1 className="hero-title hero-title--fuzz">
              <span>{t('line1')}</span>
              <span>{t('line2')}</span>
              <span>{t('line3')}</span>
            </h1>
          </div>

          <div className="hero-corner-right">
            <p className="hero-fuzz-blurb">
              <strong>{t('manifesto2Strong')}</strong> {t('manifesto2Span')}. {t('manifesto3Strong')} {t('manifesto3Span')}.
            </p>

            <div className="hero-fuzz-ticker micro" aria-label={`${tNav('cities.london')} ${londonTicker}`}>
              <span className="hero-ticker-tri" aria-hidden="true">▶</span>
              <span className="hero-ticker-city">{tNav('cities.london')}</span>
              <span className="hero-ticker-digits">{londonTicker}</span>
            </div>

            <div className="hero-fuzz-cta-row">
              <Link href="/work" className="fuzz-cta-pill micro">
                <span>{tShowcase('discoverAll')}</span>
                <span className="fuzz-cta-arrow" aria-hidden="true">↗</span>
              </Link>
              <button
                type="button"
                className="fuzz-scroll-btn"
                onClick={onScroll}
                aria-label={t('scrollArrowAria')}
              >
                <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
