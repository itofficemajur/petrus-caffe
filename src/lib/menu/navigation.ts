import { type Locale, routing } from '@/i18n/routing';
import type { MenuNode, MenuResult } from '@/lib/menu/types';

export type MenuNavigationNode = {
  id: string;
  title: string;
  slug: string;
  accordionOnly: boolean;
  items: MenuNavigationNode[];
};

type TranslatedPaths = Partial<Record<Locale, string[]>>;
export type MenuNavigationResult = {
  status: MenuResult['status'];
  groups: MenuNavigationNode[];
  translations: Record<string, TranslatedPaths>;
};

// Keep content, prices, assets and foreign-language titles on the server.
export function createMenuNavigation(menu: MenuResult, locale: Locale): MenuNavigationResult {
  const translations: MenuNavigationResult['translations'] = {};
  function collectPaths(nodes: MenuNode[], parents: TranslatedPaths) {
    for (const node of nodes) {
      const paths: TranslatedPaths = {};
      for (const language of routing.locales) {
        const parent = parents[language];
        const slug = node.slugs[language];
        if (parent && slug && node.titles[language]) {
          paths[language] = [...parent, slug];
        }
      }
      const currentPath = paths[locale];
      if (currentPath) {
        translations[currentPath.join('/')] = paths;
      }
      collectPaths(node.items, paths);
    }
  }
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
  collectPaths(menu.groups, Object.fromEntries(routing.locales.map((language) => [language, []])));

  return { status: menu.status, groups: categories(menu.groups), translations };
}
