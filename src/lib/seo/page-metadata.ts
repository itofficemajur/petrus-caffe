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
  image?: { url: string; alt: string; width: number; height: number };
};

export function createPageMetadata({
  locale,
  path,
  title,
  description,
  image,
}: PageMetadataOptions): Metadata {
  const origin = siteConfig.baseUrl;
  const socialImage = image
    ? { ...image, url: new URL(image.url, origin).href }
    : { url: defaultSeoImage, alt: title };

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
      images: [socialImage],
    },
    twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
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
