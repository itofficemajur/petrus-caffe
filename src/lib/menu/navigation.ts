import { type Locale, routing } from '@/i18n/routing';
import { findMenuPath, type MenuNode, type MenuResult, resolveMenu } from '@/lib/menu/types';

export type MenuNavigationNode = {
  id: string;
  title: string;
  slug: string;
  accordionOnly: boolean;
  items: MenuNavigationNode[];
};

export type MenuRouteTranslations = {
  sourcePath: string;
  paths: Partial<Record<Locale, string[]>>;
};
export type MenuNavigationResult = {
  status: MenuResult['status'];
  groups: MenuNavigationNode[];
};

// Keep content, prices, assets and foreign-language titles on the server.
export function createMenuNavigation(menu: MenuResult, locale: Locale): MenuNavigationResult {
  function categories(nodes: MenuNode[]): MenuNavigationNode[] {
    return nodes.flatMap((node) => {
      const title = node.titles[locale];
      const slug = node.slugs[locale];
      if (node.kind !== 'category' || !title || !slug) {
        return [];
      }

      return [
        {
          id: node.id,
          title,
          slug,
          accordionOnly: node.id === '3l53VNTZbLxu2CUguwMXn7' || node.slugs.sr === 'deserti',
          items: categories(node.items),
        },
      ];
    });
  }

  return { status: menu.status, groups: categories(menu.groups) };
}

// Only the current entry's equivalent paths cross the route-specific client boundary.
export function createMenuRouteTranslations(
  menu: MenuResult,
  segments: string[],
  locale: Locale,
): MenuRouteTranslations | undefined {
  const resolved = menu.status === 'ready' ? resolveMenu(menu.groups, segments, locale) : null;
  if (!resolved) {
    return undefined;
  }
  const ids = resolved.trail.map((node) => node.id);

  return {
    sourcePath: segments.join('/'),
    paths: Object.fromEntries(
      routing.locales.flatMap((language) => {
        const path = findMenuPath(menu.groups, ids, language);

        return path ? [[language, path]] : [];
      }),
    ),
  };
}
