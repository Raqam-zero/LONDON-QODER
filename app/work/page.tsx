import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Work from '../components/Work';
import './work.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metadata');
  return {
    title: t('workTitle'),
    description: t('workDescription'),
  };
}

export default function WorkPage() {
  return <Work />;
}
