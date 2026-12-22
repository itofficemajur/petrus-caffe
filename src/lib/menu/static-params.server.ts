import 'server-only';

import { hasLocale } from 'next-intl';

import { type Locale, routing } from '@/i18n/routing';

import { createLegacyMenuPaths } from './legacy-paths';
import { getMenu } from './menu.server';
import type { MenuNode } from './types';

export async function generateMenuStaticParams({ params }: { params: { locale: string } }) {
  const requested = params.locale;
  if (!hasLocale(routing.locales, requested)) {
    throw new Error('Invalid locale during menu route generation');
  }
  const locale: Locale = requested;
  const menu = await getMenu();
  if (menu.status !== 'ready') {
    throw new Error('Cannot generate menu routes without validated published content');
  }
  const paths = new Map<string, { segments: string[] }>();
  function visit(nodes: MenuNode[], parent: string[]) {
    for (const node of nodes) {
      const slug = node.slugs[locale];
      if (!slug || !node.titles[locale]) {
        continue;
      }
      const segments = [...parent, slug];
      paths.set(segments.join('/'), { segments });
      visit(node.items, segments);
    }
  }
  visit(menu.groups, []);
  for (const segments of createLegacyMenuPaths(menu.groups, locale)) {
    paths.set(segments.join('/'), { segments });
  }

  return [...paths.values()];
}
