'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useState } from 'react';
import WorkType from './WorkType';

interface ServiceImage {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
}

interface CallUsData {
  one: {
    title: string;
    baseline: string;
    paragraphs: string[];
    teamLabel: string;
    credits: string;
    image: ServiceImage;
  };
  two: {
    title: string;
    baseline: string;
    paragraphs: string[];
    quote: string[];
    quoteAuthor: string[];
    projectSlug: string;
    image: ServiceImage;
  };
  three: {
    title: string;
    baseline: string;
    paragraphs: string[];
    quote: string[];
    quoteAuthor: string[];
    image: ServiceImage;
  };
}

function MultilineText({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((paragraph, pIndex) => (
        <p key={pIndex}>
          {paragraph.split('\n').map((line, lIndex) => (
            <Fragment key={lIndex}>
              {lIndex > 0 ? <br /> : null}
              {line}
            </Fragment>
          ))}
        </p>
      ))}
    </>
  );
}

function FadePhoto({ image, sizes, className = '' }: { image: ServiceImage; sizes: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <Image
      src={image.src}
      width={image.width}
      height={image.height}
      alt={image.alt}
      sizes={sizes}
      placeholder={image.blurDataURL ? 'blur' : 'empty'}
      blurDataURL={image.blurDataURL || undefined}
      onLoad={() => setLoaded(true)}
      className={`services-photo${loaded ? ' is-loaded' : ''}${className ? ` ${className}` : ''}`}
      draggable={false}
    />
  );
}

export default function ServicesCallUs({
  citiesText,
  callUs,
  onProjectCursorEnter,
  onProjectCursorLeave,
}: {
  citiesText: string;
  callUs: CallUsData;
  onProjectCursorEnter: () => void;
  onProjectCursorLeave: () => void;
}) {
  const { one, two, three } = callUs;

  return (
    <div className="services-black">
      <div className="services-cities" data-cities-parallax="true" aria-hidden="true">
        <span className="h2">{citiesText}</span>
      </div>

      {/* Chapter 1: Fresh perspective + Team portrait */}
      <section className="services-section services-section--sm container" aria-labelledby="callus-1-title">
        <div className="services-section-inner">
          <div className="row is-stretch">
            <div className="col services-col-eyebrow">
              <span className="services-section-info small">Call us if</span>
            </div>
            <div className="col services-col-title">
              <h2 id="callus-1-title" className="services-section-title h2">
                <WorkType text={one.title} />
              </h2>
            </div>
          </div>

          <div className="services-callus-content row is-bottom">
            <div className="col services-callus-copy-col">
              <div className="row">
                <div className="col services-justify-col services-justify-col--wide">
                  <span className="services-section-justify small">{one.baseline}</span>
                </div>
              </div>
              <div className="services-wysiwyg text">
                {one.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="col services-callus-right">
              <div className="row">
                <div className="col services-callus-right-inner">
                  <a
                    className="services-callus-team text tertiary-link"
                    href="https://monopo.london/team"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="tertiary-link-label">{one.teamLabel}</span>
                    <span className="tertiary-link-icon services-tertiary-arrow-right" aria-hidden="true">→</span>
                  </a>
                  <a
                    className="services-callus-img-link"
                    href="https://monopo.london/team"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={one.teamLabel}
                  >
                    <div
                      className="services-callus-img"
                      style={{
                        aspectRatio: `${one.image.width} / ${one.image.height}`,
                        backgroundImage: one.image.blurDataURL ? `url(${one.image.blurDataURL})` : undefined,
                      }}
                    >
                      <FadePhoto image={one.image} sizes="(max-width: 767px) 93vw, (max-width: 979px) 42vw, 25vw" />
                    </div>
                  </a>
                  <span className="services-callus-credits small">{one.credits}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 2: Capture the imagination + Yonex quote & linked showcase */}
      <section className="services-section services-section--sm container" aria-labelledby="callus-2-title">
        <div className="services-section-inner">
          <div className="row is-stretch">
            <div className="col services-col-eyebrow">
              <span className="services-section-info small">Call us if</span>
            </div>
            <div className="col services-col-title">
              <h2 id="callus-2-title" className="services-section-title h2">
                <WorkType text={two.title} />
              </h2>
            </div>
          </div>

          <div className="services-callus-content services-callus-content--alt row is-stretch">
            <div className="col services-callus-col services-callus-copy-col">
              <div className="row">
                <div className="col services-justify-col services-justify-col--narrow">
                  <span className="services-section-justify small">{two.baseline}</span>
                </div>
              </div>
              <div className="services-wysiwyg text">
                {two.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            <blockquote className="col services-callus-col services-quote">
              <div className="services-callus-quote services-wysiwyg h5 is-semibold">
                {two.quote.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <footer className="row">
                <div className="col services-quote-author-col">
                  <div className="services-callus-quote-author services-wysiwyg small">
                    <MultilineText lines={two.quoteAuthor} />
                  </div>
                </div>
              </footer>
            </blockquote>
          </div>

          <div className="row">
            <div className="col services-imgbig-col">
              <Link
                href={`/work/${two.projectSlug}`}
                className="services-callus-imgbig is-interactive"
                style={{
                  aspectRatio: `${two.image.width} / ${two.image.height}`,
                  backgroundImage: two.image.blurDataURL ? `url(${two.image.blurDataURL})` : undefined,
                }}
                onPointerEnter={onProjectCursorEnter}
                onPointerLeave={onProjectCursorLeave}
                aria-label="View Yonex Astrox 88 S/D launch campaign project"
              >
                <FadePhoto image={two.image} sizes="(max-width: 979px) 94vw, 80vw" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 3: Partner rather than supplier + CAS quote & showcase */}
      <section className="services-section services-section--sm container" aria-labelledby="callus-3-title">
        <div className="services-section-inner">
          <div className="row is-stretch">
            <div className="col services-col-eyebrow">
              <span className="services-section-info small">Call us if</span>
            </div>
            <div className="col services-col-title">
              <h2 id="callus-3-title" className="services-section-title h2">
                <WorkType text={three.title} />
              </h2>
            </div>
          </div>

          <div className="services-callus-content services-callus-content--alt row is-stretch">
            <div className="col services-callus-col services-callus-copy-col">
              <div className="row">
                <div className="col services-justify-col services-justify-col--wide">
                  <span className="services-section-justify small">{three.baseline}</span>
                </div>
              </div>
              <div className="services-wysiwyg text">
                {three.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            <blockquote className="col services-callus-col services-quote">
              <div className="services-callus-quote services-wysiwyg h5 is-semibold">
                {three.quote.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <footer className="row">
                <div className="col services-quote-author-col">
                  <div className="services-callus-quote-author services-wysiwyg small">
                    <MultilineText lines={three.quoteAuthor} />
                  </div>
                </div>
              </footer>
            </blockquote>
          </div>

          <div className="row">
            <div className="col services-imgbig-col">
              <div
                className="services-callus-imgbig"
                style={{
                  aspectRatio: `${three.image.width} / ${three.image.height}`,
                  backgroundImage: three.image.blurDataURL ? `url(${three.image.blurDataURL})` : undefined,
                }}
              >
                <FadePhoto image={three.image} sizes="(max-width: 979px) 94vw, 80vw" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="services-cities" data-cities-parallax="true" aria-hidden="true">
        <span className="h2">{citiesText}</span>
      </div>
    </div>
  );
}
