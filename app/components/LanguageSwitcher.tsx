'use client';

import { useTranslations } from 'next-intl';
import { localeLabels, localeNames, type Locale } from '../../i18n/config';
import { useAppLocale } from './LocaleProvider';

const SWITCHER_LOCALES: readonly Locale[] = ['en', 'ar'];

export default function LanguageSwitcher({ onSelect }: { onSelect?: () => void }) {
  const t = useTranslations('nav');
  const { locale, setLocale } = useAppLocale();

  const handleSelect = (next: Locale) => {
    setLocale(next);
    onSelect?.();
  };

  return (
    <div className="lang-switcher micro" role="group" aria-label={t('languageSwitcher')}>
      {SWITCHER_LOCALES.map(code => (
        <button
          key={code}
          type="button"
          lang={code}
          className={`lang-switcher-btn${locale === code ? ' is-active' : ''}`}
          aria-pressed={locale === code}
          aria-label={localeNames[code]}
          onClick={() => handleSelect(code)}
        >
          {localeLabels[code]}
        </button>
      ))}
    </div>
  );
}
