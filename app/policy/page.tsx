import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { defaultLocale, isValidLocale, type Locale } from '../../i18n/config';
import Policy from '../components/Policy';
import { getLocalizedPolicyData } from '../lib/localizedData';
import './policy.css';

export async function generateMetadata(): Promise<Metadata> {
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const data = getLocalizedPolicyData(locale);
  return {
    title: data.metaTitle,
    description: data.metaDescription,
  };
}

export default function PolicyPage() {
  return <Policy />;
}
