import { expect, test } from '@playwright/test';

import { routing } from '../src/i18n/routing';
import { createMenuNavigation, createMenuRouteTranslations } from '../src/lib/menu/navigation';
import type { MenuNode, MenuResult } from '../src/lib/menu/types';

function category(): MenuNode {
  return {
    id: 'category',
    kind: 'category',
    titles: { sr: 'Kategorija', en: 'Category', hu: 'Kategória', de: 'Kategorie', ru: 'Категория' },
    slugs: { sr: 'kategorija', en: 'category', hu: 'kategoria', de: 'kategorie', ru: 'kategoriya' },
    descriptions: { sr: 'Server-only category description' },
    items: [
      {
        id: 'dish',
        kind: 'product',
        titles: { sr: 'Jelo', en: 'Dish', hu: 'Étel', de: 'Gericht', ru: 'Блюдо' },
        slugs: { sr: 'jelo', en: 'dish', hu: 'etel', de: 'gericht', ru: 'blyudo' },
        descriptions: { sr: 'Server-only product description' },
        price: 12345,
        available: true,
        image: {
          url: 'https://images.ctfassets.net/private-catalog-photo.jpg',
          width: 1000,
          height: 800,
          alt: 'Photo',
        },
        items: [],
      },
    ],
  };
}

for (const locale of routing.locales) {
  test(`navigation projection retains localized links without catalog content in ${locale}`, () => {
    const node = category();
    const data = createMenuNavigation({ status: 'ready', groups: [node] }, locale);
    expect(data.groups).toEqual([
      {
        id: node.id,
        title: node.titles[locale],
        slug: node.slugs[locale],
        accordionOnly: false,
        items: [],
      },
    ]);
    expect(data).not.toHaveProperty('translations');
    const segments = [node.slugs[locale]!, node.items[0].slugs[locale]!];
    const current = createMenuRouteTranslations(
      { status: 'ready', groups: [node] },
      segments,
      locale,
    );
    expect(current?.sourcePath).toBe(segments.join('/'));
    for (const target of routing.locales) {
      expect(current?.paths[target]).toEqual([node.slugs[target], node.items[0].slugs[target]]);
    }
    const payload = JSON.stringify(data);
    for (const field of [
      'descriptions',
      'price',
      'available',
      'image',
      'Server-only',
      'ctfassets',
    ]) {
      expect(payload).not.toContain(field);
    }
    for (const foreign of routing.locales.filter((other) => other !== locale)) {
      expect(payload).not.toContain(`"${node.titles[foreign]}"`);
    }
  });
}

test('missing translated parents exclude descendant routes without borrowing another language', () => {
  const node = category();
  delete node.titles.hu;
  const data = createMenuRouteTranslations(
    { status: 'ready', groups: [node] },
    ['kategorija', 'jelo'],
    'sr',
  );
  expect(data?.paths.hu).toBeUndefined();
  expect(createMenuNavigation({ status: 'ready', groups: [node] }, 'hu').groups).toEqual([]);
});

for (const status of ['configuration', 'missing', 'error'] as const) {
  test(`navigation preserves the ${status} state`, () => {
    const menu: MenuResult = { status, groups: [] };
    expect(createMenuNavigation(menu, 'sr')).toEqual({ status, groups: [] });
  });
}
