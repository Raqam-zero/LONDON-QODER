'use client';

import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isRtlLocale, LOCALE_COOKIE, type Locale } from '../../i18n/config';
import enMessages from '../../messages/en.json';
import arMessages from '../../messages/ar.json';
import frMessages from '../../messages/fr.json';
import jaMessages from '../../messages/ja.json';

const ALL_MESSAGES: Record<Locale, AbstractIntlMessages> = {
  en: enMessages as unknown as AbstractIntlMessages,
  ar: arMessages as unknown as AbstractIntlMessages,
  fr: frMessages as unknown as AbstractIntlMessages,
  ja: jaMessages as unknown as AbstractIntlMessages,
};

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function useAppLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useAppLocale must be used within LocaleProvider');
  return ctx;
}

export default function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = isRtlLocale(next) ? 'rtl' : 'ltr';
      setLocaleState(next);
      router.refresh();
    },
    [locale, router],
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      <NextIntlClientProvider locale={locale} messages={ALL_MESSAGES[locale]}>
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}
