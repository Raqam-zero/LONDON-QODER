import type { Metadata } from 'next';
import localFont from 'next/font/local';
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

export const metadata: Metadata = {
  title: 'monopo london | Tokyo-born design-driven creative agency.',
  description: 'We are a design-driven creative agency working across branding, digital design and communications. Based in London, born in Tokyo.',
  icons: { icon: '/favicon.png' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${roobert.variable} ${japanese.variable}`}>
      <body>
        {children}
        <ScrollEffects />
        <RouteTransition />
      </body>
    </html>
  );
}
