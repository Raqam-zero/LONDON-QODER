import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import localFont from 'next/font/local';
import { getLocale, getTranslations } from 'next-intl/server';
import { isRtlLocale, isValidLocale, defaultLocale, type Locale } from '../i18n/config';
import LocaleProvider from './components/LocaleProvider';
import RouteTransition from './components/RouteTransition';
import ScrollEffects from './components/ScrollEffects';
import './globals.css';

const roobert = localFont({
  src: [
    { path: '../public/fonts/Roobert-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../public/fonts/Roobert-RegularItalic.woff2', weight: '400', style: 'italic' },
    { path: '../public/fonts/Roobert-SemiBold.woff2', weight: '600', style: 'normal' },
    { path: '../public/fonts/Roobert-SemiBoldItalic.woff2', weight: '600', style: 'italic' },
    { path: '../public/fonts/Roobert-Bold.woff2', weight: '800', style: 'normal' },
    { path: '../public/fonts/Roobert-BoldItalic.woff2', weight: '800', style: 'italic' },
  ],
  variable: '--font-roobert',
  display: 'swap',
});
const japanese = localFont({ src: '../public/fonts/NotoSansCJKjp-Regular.woff2', variable: '--font-japanese', display: 'swap' });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metadata');
  return {
    title: t('homeTitle'),
    description: t('homeDescription'),
    icons: { icon: '/favicon.png' },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const rawLocale = await getLocale();
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dir = isRtlLocale(locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} className={`${roobert.variable} ${japanese.variable} ${arabic.variable}`}>
      <body>
        <LocaleProvider initialLocale={locale}>
          {children}
          <ScrollEffects />
          <RouteTransition />
        </LocaleProvider>
      </body>
    </html>
  );
}
