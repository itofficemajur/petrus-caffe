import type { Locale } from '@/i18n/routing';

import { findMenuPath, type MenuNode, resolveMenu } from './types';

const dessertIds = new Set([
  '1fZ8g1RgfOk5sxCNOUA77d',
  '1QVYzFTabTUjx44EqGVud8',
  '7KjhmXYwW8AIzLxorBQBvv',
  'HoZhyd1hoiqHUKEoUHeTk',
]);
const movedProducts: Record<string, string> = {
  '6R8JGzcZf5uCf4iqkVD89i': '2EPh8jo5qpUFY9CfS0l4Lr',
  nbbD9VxxHYiZSwn8xETlW: '2EPh8jo5qpUFY9CfS0l4Lr',
  '7a7ibG3oHTScRRz9jxZcOH': 'yDol6k1FLZwC0dmC1QpGo',
};

// Preserve previously published local URLs after the owner-approved CMS regrouping.
export function findLegacyMenuPath(
  groups: MenuNode[],
  segments: string[],
  locale: Locale,
): string[] | null {
  function visit(nodes: MenuNode[], ids: string[]): string[] | null {
    for (const node of nodes) {
      const trail = [...ids, node.id];
      const previousParent = groups.find((group) => group.id === movedProducts[node.id]);
      const previousPath = dessertIds.has(node.id)
        ? [node.slugs[locale]]
        : previousParent
          ? [previousParent.slugs[locale], node.slugs[locale]]
          : null;
      if (
        previousPath &&
        previousPath.every((segment, index) => segment && segments[index] === segment)
      ) {
        const path = findMenuPath(groups, trail, locale);
        if (path) {
          return [...path, ...segments.slice(previousPath.length)];
        }
      }
      const found = visit(node.items, trail);
      if (found) {
        return found;
      }
    }

    return null;
  }

  return visit(groups, []);
}

// Enumerate finite legacy aliases, including descendants of regrouped categories.
export function createLegacyMenuPaths(groups: MenuNode[], locale: Locale): string[][] {
  const paths: string[][] = [];
  function descendants(nodes: MenuNode[], parent: string[]) {
    paths.push(parent);
    for (const node of nodes) {
      const slug = node.slugs[locale];
      if (slug && node.titles[locale]) {
        descendants(node.items, [...parent, slug]);
      }
    }
  }
  function visit(nodes: MenuNode[]) {
    for (const node of nodes) {
      const slug = node.slugs[locale];
      const previousParent = groups.find((group) => group.id === movedProducts[node.id]);
      if (slug && node.titles[locale]) {
        if (dessertIds.has(node.id)) {
          descendants(node.items, [slug]);
        } else if (previousParent?.slugs[locale]) {
          descendants(node.items, [previousParent.slugs[locale], slug]);
        }
      }
      visit(node.items);
    }
  }
  visit(groups);

  return paths.filter((segments) => {
    const target = findLegacyMenuPath(groups, segments, locale);

    return target && resolveMenu(groups, target, locale);
  });
}
