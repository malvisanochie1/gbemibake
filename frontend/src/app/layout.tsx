import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';

import { FloatingWhatsApp } from '@/components/layout/FloatingWhatsApp';
import { IntroCurtain } from '@/components/layout/IntroCurtain';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SITE } from '@/config/site';

import './globals.css';

const jakarta = localFont({
  src: '../assets/fonts/plus-jakarta-sans.woff2',
  variable: '--font-jakarta',
  weight: '200 800',
  display: 'swap',
});

const bricolage = localFont({
  src: '../assets/fonts/bricolage-grotesque.woff2',
  variable: '--font-bricolage',
  weight: '200 800',
  display: 'swap',
});

const dancing = localFont({
  src: '../assets/fonts/dancing-script.woff2',
  variable: '--font-dancing',
  weight: '400 700',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: `${SITE.name} · ${SITE.tagline}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
};

export const viewport: Viewport = {
  themeColor: '#1f0104',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-NG" className={`${jakarta.variable} ${bricolage.variable} ${dancing.variable}`}>
      <body className="min-h-dvh overflow-x-clip">
        <IntroCurtain />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
        <FloatingWhatsApp />
      </body>
    </html>
  );
}
