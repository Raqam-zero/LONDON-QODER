import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CaseStudy from '../../components/CaseStudy';
import { getAllProjectSlugs, getProjectBySlug, getRelatedProjects } from '../../lib/caseStudies';
import './project.css';

export function generateStaticParams() {
  return getAllProjectSlugs().map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: 'Not Found | monopo london' };
  return {
    title: project.metaTitle,
    description: project.metaDescription || undefined,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  const related = getRelatedProjects(slug);
  return <CaseStudy project={project} related={related} />;
}
