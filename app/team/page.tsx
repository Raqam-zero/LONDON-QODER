import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { defaultLocale, isValidLocale, type Locale } from '../../i18n/config';
import Team from '../components/Team';
import { getLocalizedTeamData } from '../lib/localizedData';
import './team.css';

export async function generateMetadata(): Promise<Metadata> {
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const data = getLocalizedTeamData(locale);
  return {
    title: data.metaTitle,
    description: data.metaDescription,
  };
}

export default function TeamPage() {
  return <Team />;
}
