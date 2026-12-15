import type { Locale } from '@/i18n/routing';

export type MenuNode = {
  id: string;
  kind: 'category' | 'product';
  titles: Partial<Record<Locale, string>>;
  slugs: Partial<Record<Locale, string>>;
  descriptions: Partial<Record<Locale, string>>;
  price?: number;
  priceAlternative?: number;
  showImage?: boolean;
  menuPresentation?: 'feature' | 'list' | 'notice';
  available?: boolean;
  noIndex?: boolean;
  noFollow?: boolean;
  image?: {
    url: string;
    width: number;
    height: number;
    alt: string;
    alts?: Partial<Record<Locale, string>>;
  };
  items: MenuNode[];
};
export type MenuResult =
  | { status: 'ready'; groups: MenuNode[] }
  | { status: 'configuration' | 'missing' | 'error'; groups: [] };

export function resolveMenu(groups: MenuNode[], segments: string[], locale: Locale) {
  let items = groups;
  const trail: MenuNode[] = [];
  for (const segment of segments) {
    const node = items.find((item) => item.slugs[locale] === segment);
    if (!node || !node.titles[locale]) {
      return null;
    }
    trail.push(node);
    items = node.items;
  }

  return { trail, node: trail.at(-1), items };
}

export function findMenuPath(groups: MenuNode[], ids: string[], locale: Locale): string[] | null {
  let items = groups;
  const segments: string[] = [];
  for (const id of ids) {
    const node = items.find((item) => item.id === id);
    if (!node?.slugs[locale] || !node.titles[locale]) {
      return null;
    }
    segments.push(node.slugs[locale]);
    items = node.items;
  }

  return segments;
}
