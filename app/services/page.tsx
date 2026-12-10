import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { defaultLocale, isValidLocale, type Locale } from '../../i18n/config';
import Services from '../components/Services';
import { getLocalizedServicesData } from '../lib/localizedData';
import './services.css';

export async function generateMetadata(): Promise<Metadata> {
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const data = getLocalizedServicesData(locale);
  return {
    title: data.metaTitle,
    description: data.metaDescription,
  };
}

export default function ServicesPage() {
  return <Services />;
}
