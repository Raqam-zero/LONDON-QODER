import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { defaultLocale, isValidLocale, type Locale } from '../../../i18n/config';
import CaseStudy from '../../components/CaseStudy';
import { getAllProjectSlugs, getProjectBySlug, getRelatedProjects } from '../../lib/caseStudies';
import { getLocalizedProject } from '../../lib/localizedData';
import './project.css';

export function generateStaticParams() {
  return getAllProjectSlugs().map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    const t = await getTranslations('metadata');
    return { title: t('notFoundTitle') };
  }
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const localized = getLocalizedProject(project, locale);
  return {
    title: localized.metaTitle,
    description: localized.metaDescription || undefined,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  const related = getRelatedProjects(slug);
  return <CaseStudy project={project} related={related} />;
}
