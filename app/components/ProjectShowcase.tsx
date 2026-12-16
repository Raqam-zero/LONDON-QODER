'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { projects } from '../lib/projects';

export default function ProjectShowcase({ active }: { active: number }) {
  const t = useTranslations('showcase');
  const localizedProjects = projects.map(project => ({
    ...project,
    title: t(`projects.${project.slug}.title`),
    categories: t.raw(`projects.${project.slug}.categories`) as string[],
  }));

  const safeActive = Math.min(Math.max(active, 0), Math.max(0, localizedProjects.length - 1));
  const activeProject = localizedProjects[safeActive];

  if (!activeProject) return null;

  return (
    <section
      id="work"
      className="work"
      style={{ '--work-count': localizedProjects.length } as React.CSSProperties}
      aria-label={t('ariaLabel')}
    >
      {localizedProjects.map(project => (
        <div className="work-section container" key={project.slug}>
          <div className="row">
            <div className="col col-13 offset-6 project-mobile-image">
              <Link href={`/work/${project.slug}`} aria-label={t('viewProjectAria', { title: project.title })}>
                <Image src={project.image} alt={project.title} width={1900} height={1188} loading="eager" sizes="(max-width: 767px) 93vw, 54vw" />
              </Link>
            </div>
          </div>
        </div>
      ))}
      <div className="work-sticky">
        <div className="work-image-wrap container">
          <div className="row">
            <div className="col col-13 offset-6 project-image-column">
              <Link
                href={`/work/${activeProject.slug}`}
                className="work-image-region"
                aria-label={t('viewProjectAria', { title: activeProject.title })}
              />
            </div>
          </div>
        </div>
        <div className="work-meta container">
          <div className="row">
            <div className="col col-1 offset-2 ruler-column">
              <div className="ruler" aria-hidden="true">
                <span className="ruler-marker" style={{ transform: `translateY(${safeActive * 153}px)` }} />
                {Array.from({ length: 28 }, (_, index) => (
                  <i className={index % 9 === 0 ? 'major' : ''} key={index} />
                ))}
              </div>
            </div>
            <div className="col col-9 project-copy">
              <div className="small recent-work">{t('recentWork')}</div>
              <div className="project-titles">
                {localizedProjects.map((project, index) => (
                  <div
                    className={`project-title${index === active ? ' is-active' : index < active ? ' is-previous' : ' is-next'}`}
                    key={project.slug}
                    aria-hidden={index !== active}
                  >
                    <h2 className="h3">{project.title}</h2>
                    <ul className="project-categories micro">
                      {project.categories.map(category => (
                        <li key={category}>{category}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <Link href="/work" className="pill all-projects">
          <span>{t('discoverAll')}</span>
          <span>→</span>
        </Link>
      </div>
    </section>
  );
}
