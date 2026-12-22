import type { MetadataRoute } from 'next';

import { indexablePaths, siteConfig } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getBar } from '@/lib/bar/bar.server';
import { getMenu } from '@/lib/menu/menu.server';
import { createMenuSitemap } from '@/lib/seo/menu-sitemap';
import { getPageImages } from '@/lib/seo/page-images';

export const revalidate = false;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteConfig.baseUrl;

  const [menu, bar] = await Promise.all([getMenu(), getBar()]);
  if (bar.status === 'error' || bar.status === 'configuration') {
    throw new Error('Unable to generate image sitemap data without the Bar data');
  }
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
      images: getPageImages(path, bar).map((src) => new URL(src, origin).href),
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
