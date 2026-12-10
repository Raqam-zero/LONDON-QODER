'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import WorkType from './WorkType';

interface ClientLogo {
  slug: string;
  name: string;
  src: string;
  width: number;
  height: number;
  displayWidth: number;
  displayHeight: number;
}

export default function ServicesClients({
  title,
  logos,
}: {
  title: string;
  logos: ClientLogo[];
}) {
  const t = useTranslations('services');
  return (
    <div className="services-black services-black--alt">
      <section className="container" aria-labelledby="services-clients-title">
        <div className="row is-stretch">
          <div className="col services-col-eyebrow">
            <span className="services-section-info small">{t('clientsEyebrow')}</span>
          </div>
          <div className="col services-col-narrow-title">
            <h2 id="services-clients-title" className="services-section-title h2">
              <WorkType text={title} />
            </h2>
          </div>
        </div>

        <div className="row">
          <div className="col services-logos-col">
            <div className="services-logos">
              {logos.map((logo, index) => {
                const desktopCol = (index % 3) + 1;
                const mobileCol = (index % 2) + 1;
                const desktopDivider = (index + 1) % 3 === 0;
                const mobileDivider = (index + 1) % 2 === 0;
                return (
                  <Fragment key={logo.slug}>
                    <div className={`services-logos-item is-d-col-${desktopCol} is-m-col-${mobileCol}`}>
                      <Image
                        src={logo.src}
                        width={logo.width}
                        height={logo.height}
                        alt={logo.name}
                        sizes="(max-width: 767px) 160px, (max-width: 979px) 200px, 260px"
                        draggable={false}
                      />
                    </div>
                    {desktopDivider && <div className="services-logos-line services-logos-line--desktop" aria-hidden="true" />}
                    {mobileDivider && <div className="services-logos-line services-logos-line--mobile" aria-hidden="true" />}
                  </Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
