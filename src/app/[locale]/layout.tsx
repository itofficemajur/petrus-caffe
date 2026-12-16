import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { MenuNavigationProvider } from '@/components/menu/menu-navigation-provider';
import { Box, type SystemStyleObject } from '@/components/ui/chakra';
import { Provider } from '@/components/ui/provider';
import { siteIcons } from '@/config/icons';
import { siteConfig } from '@/config/site';
import { routing } from '@/i18n/routing';
import { getMenuNavigation } from '@/lib/menu/navigation.server';
import { serializeJsonLd, siteJsonLd } from '@/lib/seo/structured-data';
import { petrusSerif } from '@/theme/fonts';

export const revalidate = 3600;
export const dynamicParams = false;
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.baseUrl),
  title: 'Petrus Caffe',
  icons: siteIcons,
  manifest: '/manifest.webmanifest',
};
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const navigation = getMenuNavigation(locale);

  return (
    <html lang={locale} className={petrusSerif.variable} data-scroll-behavior="smooth">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd()) }}
        />
        <NextIntlClientProvider>
          <Provider>
            <MenuNavigationProvider value={navigation}>
              <Header />
              <Box as="main" id="main-content" tabIndex={-1} sx={style.layout.main}>
                {children}
              </Box>
              <Footer />
            </MenuNavigationProvider>
          </Provider>
        </NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

const style = {
  layout: {
    main: {
      width: '100%',
      minHeight: '230px',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
