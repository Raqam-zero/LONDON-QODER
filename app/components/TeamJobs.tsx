'use client';

import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import CirclesLottie from './CirclesLottie';
import WorkType from './WorkType';

interface RichSpan {
  start: number;
  end: number;
  type: string;
}

interface RichBlock {
  type: string;
  text: string;
  spans: RichSpan[];
}

function renderRichText(blocks: RichBlock[]) {
  return blocks.map((block, blockIndex) => {
    const { text, spans } = block;
    const renderSegment = (segmentText: string, baseOffset: number): ReactNode => {
      const lines = segmentText.split('\n');
      return lines.map((line, lIdx) => (
        <Fragment key={`${baseOffset}-${lIdx}`}>
          {lIdx > 0 ? <br /> : null}
          {line}
        </Fragment>
      ));
    };

    if (!spans.length) {
      return <p key={blockIndex}>{renderSegment(text, 0)}</p>;
    }

    const boundaries = new Set<number>([0, text.length]);
    for (const span of spans) {
      boundaries.add(Math.max(0, Math.min(text.length, span.start)));
      boundaries.add(Math.max(0, Math.min(text.length, span.end)));
    }
    const points = [...boundaries].sort((a, b) => a - b);

    return (
      <p key={blockIndex}>
        {points.slice(0, -1).map(start => {
          const end = points[points.indexOf(start) + 1];
          if (end <= start) return null;
          let node: ReactNode = renderSegment(text.slice(start, end), start);
          const active = spans.filter(s => s.start <= start && s.end >= end);
          for (const span of active) {
            if (span.type === 'strong') node = <strong>{node}</strong>;
            else if (span.type === 'em') node = <em>{node}</em>;
          }
          return <Fragment key={start}>{node}</Fragment>;
        })}
      </p>
    );
  });
}

export default function TeamJobs({
  title,
  careers,
  freelance,
}: {
  title: string;
  careers: { title: string; blocks: RichBlock[] };
  freelance: { title: string; blocks: RichBlock[] };
}) {
  const t = useTranslations('team');
  return (
    <section className="team-section container" aria-labelledby="team-jobs-title">
      <div className="team-section-inner">
        <div className="row">
          <div className="col team-col-eyebrow">
            <span className="team-section-info text">{t('jobsEyebrow')}</span>
          </div>
          <div className="col team-jobs-title-col">
            <h2 id="team-jobs-title" className="team-section-title h2">
              <WorkType text={title} />
            </h2>
          </div>
          <div className="col team-jobs-content-col">
            <div className="row">
              <div className="col team-contact-column team-jobs-careers-col">
                <div className="team-contact-info">
                  <h3 className="team-contact-info-title h5 is-semibold">
                    <WorkType text={careers.title} />
                  </h3>
                  <div className="team-wysiwyg text">{renderRichText(careers.blocks)}</div>
                </div>
              </div>
              <div className="col team-contact-column team-jobs-freelance-col">
                <div className="team-contact-info">
                  <h3 className="team-contact-info-title h5 is-semibold">
                    <WorkType text={freelance.title} />
                  </h3>
                  <div className="team-wysiwyg text">{renderRichText(freelance.blocks)}</div>
                </div>
              </div>
            </div>
            <CirclesLottie className="team-contact-circles" />
          </div>
        </div>
      </div>
    </section>
  );
}
