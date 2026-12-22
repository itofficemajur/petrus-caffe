import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { pathnames } from '../src/i18n/pathnames';
import { routing } from '../src/i18n/routing';
import { mapMenu } from '../src/lib/menu/map-menu';
import type { MenuNode } from '../src/lib/menu/types';

test('every published reachable menu entry has complete static output without ISR or fallback', () => {
  const snapshot = JSON.parse(readFileSync('.contentful-build/content.json', 'utf8'));
  const menu = mapMenu(snapshot.menu);
  expect(menu.status).toBe('ready');
  const manifest = JSON.parse(readFileSync('.next/prerender-manifest.json', 'utf8'));
  for (const locale of routing.locales) {
    let count = 0;
    function visit(nodes: MenuNode[], parent: string[]) {
      for (const node of nodes) {
        const slug = node.slugs[locale];
        if (!slug || !node.titles[locale]) {
          continue;
        }
        const segments = [...parent, slug];
        const path = `/${locale}/menu/${segments.map(encodeURIComponent).join('/')}`;
        const route = manifest.routes[path];
        expect(route, path).toBeDefined();
        expect(route.initialRevalidateSeconds, path).toBe(false);
        expect(readFileSync(`.next/server/app${path}.html`).byteLength).toBeGreaterThan(0);
        expect(readFileSync(`.next/server/app${path}.rsc`).byteLength).toBeGreaterThan(0);
        count++;
        visit(node.items, segments);
      }
    }
    visit(menu.groups, []);
    expect(count).toBeGreaterThan(0);
  }
  expect(manifest.dynamicRoutes['/[locale]/menu/[...segments]'].fallback).toBe(false);
});

for (const locale of routing.locales) {
  test(`all generated menu URLs respond without fallback rendering in ${locale}`, async ({
    request,
  }) => {
    const manifest = JSON.parse(readFileSync('.next/prerender-manifest.json', 'utf8'));
    const paths = Object.keys(manifest.routes).filter((path) =>
      path.startsWith(`/${locale}/menu/`),
    );
    const prefix = `/${locale}${pathnames['/menu'][locale]}/`;
    for (let offset = 0; offset < paths.length; offset += 8) {
      await Promise.all(
        paths.slice(offset, offset + 8).map(async (path) => {
          const response = await request.get(path.replace(`/${locale}/menu/`, prefix));
          expect(response.status(), path).toBe(200);
          expect(response.headers()['cache-control'], path).toContain('s-maxage=31536000');
          await response.dispose();
        }),
      );
    }
    const invalid = await request.get(`${prefix}not-a-published-category/random/product`);
    expect(invalid.status()).toBe(404);
  });
}
