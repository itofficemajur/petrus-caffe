import 'server-only';

import type { Metadata } from 'next';

import { siteConfig } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import type { PagePath } from '@/i18n/pathnames';
import { type Locale, routing } from '@/i18n/routing';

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
