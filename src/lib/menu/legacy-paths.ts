import type { Locale } from '@/i18n/routing';

import { findMenuPath, type MenuNode } from './types';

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
