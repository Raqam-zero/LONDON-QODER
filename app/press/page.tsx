import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { defaultLocale, isValidLocale, type Locale } from '../../i18n/config';
import Press from '../components/Press';
import { getLocalizedPressData } from '../lib/localizedData';
import './press.css';

export async function generateMetadata(): Promise<Metadata> {
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const data = getLocalizedPressData(locale);
  return {
    title: data.metaTitle,
    description: data.metaDescription,
  };
}

export default function PressPage() {
  return <Press />;
}
