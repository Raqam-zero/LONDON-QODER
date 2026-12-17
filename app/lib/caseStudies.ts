import rawData from '../../public/work/projects.json';
import type { GradientOptions } from './gradient';

export interface MediaImage {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
}

export interface RichTextSpan {
  start: number;
  end: number;
  type: string;
  url: string | null;
  target: string | null;
}

export interface RichTextBlock {
  type: string;
  text: string;
  spans: RichTextSpan[];
}

export interface MediaSliceItem {
  image: MediaImage | null;
  reveal: MediaImage | null;
  video: string | null;
  ratio: number;
}

export interface TwoColumnItem {
  leftImage: MediaImage | null;
  leftVideo: string | null;
  leftRatio: number;
  rightImage: MediaImage | null;
  rightVideo: string | null;
  rightRatio: number;
}

export type CaseStudySlice =
  | { type: 'full-width_image'; items: MediaSliceItem[] }
  | { type: 'in-margin_image'; items: MediaSliceItem[] }
  | { type: 'two_columns'; items: TwoColumnItem[] }
  | { type: 'text'; index: string | null; subtitle: string; title: string; paragraphs: RichTextBlock[] }
  | { type: 'video'; videoId: string | null; poster: MediaImage | null }
  | { type: 'gallery'; items: MediaImage[] };

export interface CaseStudyProject {
  uid: string;
  hidden?: boolean;
  layoutVariant?: 'default' | 'editorial-dark';
  title: string;
  metaTitle: string;
  metaDescription: string;
  color: string;
  gradient: GradientOptions;
  liveUrl: string | null;
  client: string;
  roles: string[];
  deliverables: string[];
  date: string;
  recognitions: { label: string; url: string | null }[];
  cover: MediaImage | null;
  thumbnail: { src: string; width: number; height: number; blurDataURL: string } | null;
  introLeft: RichTextBlock[];
  introRight: RichTextBlock[];
  audio: string | null;
  slices: CaseStudySlice[];
  team: { role: string; name: string }[];
  partners: { role: string; name: string }[];
}

const projects = rawData.projects as unknown as CaseStudyProject[];
const visibleProjects = projects.filter(project => !project.hidden);

export function getAllProjectSlugs(): string[] {
  return visibleProjects.map(project => project.uid);
}

export function getProjectBySlug(slug: string): CaseStudyProject | undefined {
  return visibleProjects.find(project => project.uid === slug);
}

export function getRelatedProjects(currentSlug: string): CaseStudyProject[] {
  return visibleProjects.filter(project => project.uid !== currentSlug).slice(0, 5);
}

const DATE_LOCALES: Record<string, string> = {
  en: 'en-GB',
  ar: 'ar',
  fr: 'fr-FR',
  ja: 'ja-JP',
};

export function formatProjectDate(dateStr: string, locale = 'en'): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(DATE_LOCALES[locale] ?? 'en-GB', { year: 'numeric', month: 'short', day: '2-digit' });
}
