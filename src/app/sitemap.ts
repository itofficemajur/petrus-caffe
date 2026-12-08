import type { MetadataRoute } from 'next';

import { indexablePaths, siteConfig } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteConfig.baseUrl;

  return indexablePaths.flatMap((path) => {
    const languages = Object.fromEntries(
      routing.locales.map((locale) => [locale, `${origin}${getPathname({ locale, href: path })}`]),
    );

    return routing.locales.map((locale) => ({
      url: `${origin}${getPathname({ locale, href: path })}`,
      alternates: { languages },
      changeFrequency: 'monthly' as const,
      priority: path === '/' ? 1 : 0.7,
    }));
  });
}
