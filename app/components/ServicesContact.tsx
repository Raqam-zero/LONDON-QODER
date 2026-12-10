'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import CirclesLottie from './CirclesLottie';
import WorkType from './WorkType';

export default function ServicesContact({
  title,
  text,
  emailLabel,
  emailHref,
  ctaLabel,
}: {
  title: string;
  text: string[];
  emailLabel: string;
  emailHref: string;
  ctaLabel: string;
}) {
  const t = useTranslations('services');
  return (
    <section className="services-section container" aria-labelledby="services-contact-title">
      <div className="services-section-inner">
        <div className="row">
          <div className="col services-col-eyebrow">
            <span className="services-section-info small">{t('contactEyebrow')}</span>
          </div>
          <div className="col services-col-narrow-title">
            <h2 id="services-contact-title" className="services-section-title h2">
              <WorkType text={title} />
            </h2>
          </div>
          <div className="col services-contact-col">
            <CirclesLottie className="services-contact-circles" />
            <div className="services-contact-item">
              <div className="row is-between">
                <div className="col services-contact-text services-wysiwyg text services-text-gray">
                  {text.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                <div className="col services-contact-link">
                  <a
                    href={emailHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="services-link-secondary"
                  >
                    {emailLabel}
                  </a>
                </div>
              </div>
            </div>
            <Link
              href="/contact"
              className="services-section-btn pill is-black"
            >
              <span>{ctaLabel}</span>
              <span className="services-pill-arrow" aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
