import 'server-only';

import type { Metadata } from 'next';

import { restaurant, siteConfig } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import type { PagePath } from '@/i18n/pathnames';
import { type Locale, routing } from '@/i18n/routing';
import { defaultSeoImage, ogLocales } from '@/lib/seo/structured-data';

type PageMetadataOptions = {
  locale: Locale;
  path: PagePath;
  title: string;
  description?: string;
};

export function createPageMetadata({
  locale,
  path,
  title,
  description,
}: PageMetadataOptions): Metadata {
  const origin = siteConfig.baseUrl;

  return {
    title,
    description,
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${origin}${getPathname({ locale, href: path })}`,
      siteName: restaurant.name,
      locale: ogLocales[locale],
      alternateLocale: routing.locales
        .filter((language) => language !== locale)
        .map((language) => ogLocales[language]),
      images: [{ url: defaultSeoImage, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [defaultSeoImage] },
    robots: { index: siteConfig.allowIndexing, follow: siteConfig.allowIndexing },
    alternates: {
      canonical: `${origin}${getPathname({ locale, href: path })}`,
      languages: Object.fromEntries(
        routing.locales.map((language) => [
          language,
          `${origin}${getPathname({ locale: language, href: path })}`,
        ]),
      ),
    },
  };
}
