import type { MetadataRoute } from 'next';

import { type Locale, routing } from '@/i18n/routing';
import type { MenuNode } from '@/lib/menu/types';

export function createMenuSitemap(
  groups: MenuNode[],
  buildUrl: (locale: Locale, segments: string[]) => string,
): MetadataRoute.Sitemap {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  function visit(nodes: MenuNode[], parents: Partial<Record<Locale, string[]>>) {
    for (const node of nodes) {
      const paths: Partial<Record<Locale, string[]>> = {};
      const languages: Record<string, string> = {};
      for (const locale of routing.locales) {
        const slug = node.slugs[locale];
        const parent = parents[locale];
        if (!parent || !slug || !node.titles[locale]) {
          continue;
        }
        const segments = [...parent, slug];
        paths[locale] = segments;
        languages[locale] = buildUrl(locale, segments);
      }
      if (!node.noIndex) {
        for (const url of Object.values(languages)) {
          entries.set(url, {
            url,
            alternates: { languages },
            ...(node.image && node.showImage !== false ? { images: [node.image.url] } : {}),
          });
        }
      }
      visit(node.items, paths);
    }
  }

  visit(groups, Object.fromEntries(routing.locales.map((locale) => [locale, []])));

  return [...entries.values()];
}
