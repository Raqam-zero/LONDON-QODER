export const locales = ['en', 'ar', 'fr', 'ja'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

export const localeLabels: Record<Locale, string> = {
  en: 'EN',
  ar: 'العربية',
  fr: 'FR',
  ja: '日本語',
};

export const localeNames: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
  fr: 'Français',
  ja: '日本語',
};

export function isValidLocale(value: string | undefined | null): value is Locale {
  return Boolean(value && (locales as readonly string[]).includes(value));
}

export function isRtlLocale(locale: Locale): boolean {
  return locale === 'ar';
}
