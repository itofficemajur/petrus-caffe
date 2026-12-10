import type { MetadataRoute } from 'next';

import { indexablePaths, siteConfig } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getMenu } from '@/lib/menu/menu.server';
import { createMenuSitemap } from '@/lib/seo/menu-sitemap';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteConfig.baseUrl;

  const menu = await getMenu();
  if (menu.status === 'error' || menu.status === 'configuration') {
    // Do not emit an incomplete sitemap during a CMS failure.
    throw new Error('Unable to generate the sitemap without the menu data');
  }

  const pages = indexablePaths.flatMap((path) => {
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

  const menuPages = createMenuSitemap(
    menu.groups,
    (locale, segments) =>
      `${origin}${getPathname({ locale, href: { pathname: '/menu/[...segments]', params: { segments } } })}`,
  );

  return [...pages, ...menuPages];
}
