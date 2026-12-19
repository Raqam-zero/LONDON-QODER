'use client';

import { useTranslations } from 'next-intl';
import { localeLabels, localeNames, type Locale } from '../../i18n/config';
import { useAppLocale } from './LocaleProvider';

function GlobeIcon() {
  return (
    <svg
      className="lang-switcher-icon"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19" />
      <path d="M12 2.5a14.5 14.5 0 0 1 0 19a14.5 14.5 0 0 1 0-19" />
    </svg>
  );
}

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
        className="lang-switcher-btn is-toggle"
        aria-label={`${t('languageSwitcher')}: ${localeNames[nextLocale]}`}
        onClick={handleToggle}
      >
        <GlobeIcon />
        <span>{localeLabels[nextLocale]}</span>
      </button>
    </div>
  );
}
