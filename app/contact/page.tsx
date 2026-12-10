import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { defaultLocale, isValidLocale, type Locale } from '../../i18n/config';
import Contact from '../components/Contact';
import { getLocalizedContactData } from '../lib/localizedData';
import './contact.css';

export async function generateMetadata(): Promise<Metadata> {
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const data = getLocalizedContactData(locale);
  return {
    title: data.metaTitle,
    description: data.metaDescription,
  };
}

export default function ContactPage() {
  return <Contact />;
}
