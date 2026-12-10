'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import WorkType from './WorkType';

interface AwardItem {
  date: string;
  type: string;
  name: string;
  url: string;
}

const DATE_LOCALES: Record<string, string> = {
  en: 'en-GB',
  ar: 'ar',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

function formatAwardDate(iso: string, locale: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? 'en-GB', {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, (month || 1) - 1, day || 1)));
}

export default function ServicesAwards({
  title,
  baseline,
  items,
}: {
  title: string;
  baseline: string;
  items: AwardItem[];
}) {
  const locale = useLocale();
  const t = useTranslations('services');

  return (
    <section className="services-section container" aria-labelledby="services-awards-title">
      <div className="services-section-inner">
        <div className="row is-stretch">
          <div className="col services-col-eyebrow">
            <span className="services-section-info small">{t('mediaEyebrow')}</span>
          </div>
          <div className="col services-col-narrow-title">
            <h2 id="services-awards-title" className="services-section-title h2">
              <WorkType text={title} />
            </h2>
          </div>
        </div>

        <div className="services-media row">
          <div className="col services-media-baseline-col">
            <p className="services-section-justify small">{baseline}</p>
          </div>
          <div className="col services-media-table-col">
            <ul className="services-media-table">
              {items.map((award, index) => (
                <li key={`${award.date}-${award.name}-${index}`}>
                  <a
                    href={award.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="services-media-table-item micro"
                  >
                    <div className="row is-middle">
                      <div className="col services-media-date services-tracking">
                        {formatAwardDate(award.date, locale)}
                      </div>
                      <div className="col services-media-main">
                        <div className="row">
                          <div className="col services-media-type services-tracking">
                            {award.type}
                          </div>
                          <div className="col services-media-name">
                            {award.name}
                          </div>
                        </div>
                      </div>
                      <div className="col services-media-arrow" aria-hidden="true">
                        ↗
                      </div>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
            <div className="services-media-btn">
              <Link href="/press" className="pill is-black">
                <span>{t('visitPress')}</span>
                <span className="services-pill-arrow" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
