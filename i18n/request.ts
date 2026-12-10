import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isValidLocale, LOCALE_COOKIE, type Locale } from './config';

function resolveLocaleFromHeader(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return defaultLocale;
  const candidates = acceptLanguage
    .split(',')
    .map(part => part.split(';')[0]?.trim().toLowerCase().split('-')[0])
    .filter(Boolean);
  for (const code of candidates) {
    if (isValidLocale(code)) return code;
  }
  return defaultLocale;
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
  let locale: Locale;

  if (isValidLocale(cookieLocale)) {
    locale = cookieLocale;
  } else {
    const headerStore = await headers();
    locale = resolveLocaleFromHeader(headerStore.get('accept-language'));
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
