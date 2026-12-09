import { expect, test } from '@playwright/test';

import { pathnames } from '../src/i18n/pathnames';
import { type Locale, routing } from '../src/i18n/routing';
import type { MenuNode } from '../src/lib/menu/types';
import { createMenuSitemap } from '../src/lib/seo/menu-sitemap';

function menuUrl(locale: Locale, segments: string[]) {
  return `https://example.com/${locale}${pathnames['/menu'][locale]}/${segments.join('/')}`;
}

function node(id: string, kind: MenuNode['kind'], items: MenuNode[] = []): MenuNode {
  return {
    id,
    kind,
    items,
    descriptions: {},
    titles: Object.fromEntries(routing.locales.map((locale) => [locale, `${id} ${locale}`])),
    slugs: Object.fromEntries(
      routing.locales.map((locale) => [locale, kind === 'category' ? id : `${id}-${locale}`]),
    ),
  };
}

test('sitemap includes every level and localized product slug with reciprocal language alternates', () => {
  const groups = [
    node('mesa', 'category', [
      node('bela-mesa', 'category', [node('file', 'product')]),
      node('direct', 'product'),
    ]),
  ];
  const entries = createMenuSitemap(groups, menuUrl);
  expect(entries).toHaveLength(20);
  const sr = entries.find(
    (entry) => entry.url === 'https://example.com/sr/jelovnik/mesa/bela-mesa/file-sr',
  );
  expect(sr?.alternates?.languages).toEqual({
    sr: 'https://example.com/sr/jelovnik/mesa/bela-mesa/file-sr',
    en: 'https://example.com/en/menu/mesa/bela-mesa/file-en',
    hu: 'https://example.com/hu/etlap/mesa/bela-mesa/file-hu',
    de: 'https://example.com/de/speisekarte/mesa/bela-mesa/file-de',
    ru: 'https://example.com/ru/menyu/mesa/bela-mesa/file-ru',
  });
  for (const entry of entries.filter((item) => item.url.includes('/file-'))) {
    expect(entry.alternates).toEqual(sr?.alternates);
    expect(entry.lastModified).toBeUndefined();
  }
  expect(entries.some((entry) => entry.url.endsWith('/mesa/direct-en'))).toBe(true);
});

test('sitemap excludes noindex and unreachable translations and deduplicates URLs', () => {
  const hidden = { ...node('hidden', 'product'), noIndex: true };
  const missing = node('missing', 'category', [node('child', 'product')]);
  delete missing.titles.hu;
  const product = node('file', 'product');
  delete product.slugs.ru;
  const entries = createMenuSitemap(
    [node('mesa', 'category', [hidden, missing, product])],
    menuUrl,
  );
  expect(entries.some((entry) => entry.url.includes('hidden'))).toBe(false);
  expect(entries.some((entry) => entry.url.includes('/hu/') && entry.url.includes('missing'))).toBe(
    false,
  );
  expect(entries.some((entry) => entry.url.endsWith('/file-ru'))).toBe(false);
  const file = entries.find((entry) => entry.url.endsWith('/file-sr'));
  expect(file?.alternates?.languages).not.toHaveProperty('ru');
  const duplicate = createMenuSitemap([product, product], menuUrl);
  expect(new Set(duplicate.map((entry) => entry.url)).size).toBe(duplicate.length);
});
