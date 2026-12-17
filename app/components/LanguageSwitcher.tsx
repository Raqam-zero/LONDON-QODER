'use client';

import { useTranslations } from 'next-intl';
import { localeLabels, localeNames, type Locale } from '../../i18n/config';
import { useAppLocale } from './LocaleProvider';

export default function LanguageSwitcher({ onSelect }: { onSelect?: () => void }) {
  const t = useTranslations('nav');
  const { locale, setLocale } = useAppLocale();
  const nextLocale: Locale = locale === 'ar' ? 'en' : 'ar';

  const handleToggle = () => {
    setLocale(nextLocale);
    onSelect?.();
  };

  return (
    <div className="lang-switcher micro" role="group" aria-label={t('languageSwitcher')}>
      <button
        type="button"
        lang={nextLocale}
        className="lang-switcher-btn is-active"
        aria-label={`${t('languageSwitcher')}: ${localeNames[nextLocale]}`}
        onClick={handleToggle}
      >
        {localeLabels[nextLocale]}
      </button>
    </div>
  );
}
