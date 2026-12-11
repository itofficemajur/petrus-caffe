import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

import { BarProvider } from '@/components/bar/bar-provider';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { MenuProvider } from '@/components/menu/menu-provider';
import { CatalogImagePreloader } from '@/components/shared/catalog-image-preloader';
import { Box, type SystemStyleObject } from '@/components/ui/chakra';
import { Provider } from '@/components/ui/provider';
import { siteIcons } from '@/config/icons';
import { routing } from '@/i18n/routing';
import { getCatalog } from '@/lib/catalog/catalog.server';
import { petrusSerif } from '@/theme/fonts';

// Temporary editorial mode: refresh the shared CMS catalog on every request.
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const dynamicParams = false;
export const metadata: Metadata = {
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
  const { menu, bar } = getCatalog();

  return (
    <html lang={locale} className={petrusSerif.variable} data-scroll-behavior="smooth">
      <body>
        <NextIntlClientProvider>
          <Provider>
            <MenuProvider value={menu}>
              <BarProvider value={bar}>
                <CatalogImagePreloader />
                <Header />
                <Box as="main" id="main-content" tabIndex={-1} sx={style.layout.main}>
                  {children}
                </Box>
                <Footer />
              </BarProvider>
            </MenuProvider>
          </Provider>
        </NextIntlClientProvider>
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
