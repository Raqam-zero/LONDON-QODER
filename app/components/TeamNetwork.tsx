'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';

interface CircleAsset {
  src: string;
  width: number;
  height: number;
}

interface Place {
  text: string;
  linkLabel: string | null;
  linkUrl: string | null;
}

export default function TeamNetwork({
  rings,
  logo,
  places,
}: {
  rings: CircleAsset[];
  logo: CircleAsset;
  places: Place[];
}) {
  const t = useTranslations('team');
  return (
    <div className="team-network container">
      <div className="row is-center">
        <div className="col team-network-circles-col">
          <div className="team-circles" data-team-circles="true" aria-label={t('networkAria')}>
            {rings.map((ring, index) => (
              <Image
                key={ring.src}
                src={ring.src}
                width={ring.width}
                height={ring.height}
                alt=""
                aria-hidden="true"
                sizes="(max-width: 767px) 93vw, 33vw"
                className={`team-circles-layer team-circles-ring-${index + 1}`}
                data-ring-index={index}
                draggable={false}
              />
            ))}
            <Image
              src={logo.src}
              width={logo.width}
              height={logo.height}
              alt="monopo"
              sizes="(max-width: 767px) 93vw, 33vw"
              className="team-circles-layer team-circles-logo"
              draggable={false}
            />
          </div>
        </div>
      </div>

      <div className="row is-center">
        <div className="col team-network-info-col">
          <div className="team-network-info">
            <div className="row">
              {places.map((place, index) => (
                <div key={index} className="col team-network-item">
                  <div className="team-network-members team-wysiwyg team-text-lg">
                    <p>
                      {place.text.split('\n').map((line, lineIndex) => (
                        <Fragment key={lineIndex}>
                          {lineIndex > 0 ? <br /> : null}
                          {line}
                        </Fragment>
                      ))}
                    </p>
                  </div>
                  {place.linkLabel && place.linkUrl && (
                    <a
                      href={place.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="team-network-link tertiary-link micro"
                    >
                      <span className="tertiary-link-icon" aria-hidden="true">↗</span>
                      <span className="tertiary-link-label">{place.linkLabel}</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
