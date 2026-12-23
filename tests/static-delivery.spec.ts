import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { createStaticPageReader } from '../scripts/lib/static-artifacts';
import { pathnames } from '../src/i18n/pathnames';
import { routing } from '../src/i18n/routing';
import { mapMenu } from '../src/lib/menu/map-menu';
import type { MenuNode } from '../src/lib/menu/types';

test('every published reachable menu entry has complete static output without ISR or fallback', async () => {
  const snapshot = JSON.parse(readFileSync('.contentful-build/content.json', 'utf8'));
  const menu = mapMenu(snapshot.menu);
  expect(menu.status).toBe('ready');
  const manifest = JSON.parse(readFileSync('.next/prerender-manifest.json', 'utf8'));
  const readPage = await createStaticPageReader();
  for (const locale of routing.locales) {
    let count = 0;
    async function visit(nodes: MenuNode[], parent: string[]) {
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
        const output = await readPage(path, route);
        expect(output.status, path).toBe(200);
        count++;
        await visit(node.items, segments);
      }
    }
    await visit(menu.groups, []);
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
    const readPage = await createStaticPageReader();
    for (let offset = 0; offset < paths.length; offset += 8) {
      await Promise.all(
        paths.slice(offset, offset + 8).map(async (path) => {
          const output = await readPage(path, manifest.routes[path]);
          const response = await request.get(path.replace(`/${locale}/menu/`, prefix), {
            maxRedirects: 0,
          });
          expect(response.status(), path).toBe(output.status);
          if (output.status !== 200) {
            expect(response.headers().location, path).toBe(output.location);
            const target = await request.get(output.location as string);
            expect(target.status(), path).toBe(200);
            await target.dispose();
          }
          expect(response.headers()['cache-control'], path).toContain('s-maxage=31536000');
          await response.dispose();
        }),
      );
    }
    const invalid = await request.get(`${prefix}not-a-published-category/random/product`);
    expect(invalid.status()).toBe(404);
  });
}
