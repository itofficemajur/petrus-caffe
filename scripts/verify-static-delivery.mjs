import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const manifest = JSON.parse(await readFile('.next/prerender-manifest.json', 'utf8'));
const menu = Object.entries(manifest.routes).filter(([path]) =>
  /^\/(sr|en|hu|de|ru)\/menu\//.test(path),
);
assert.equal(
  manifest.dynamicRoutes['/[locale]/menu/[...segments]']?.fallback,
  false,
  'Menu fallback rendering must remain disabled',
);
for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  assert(
    menu.some(([path]) => path.startsWith(`/${locale}/menu/`)),
    `No menu output for ${locale}`,
  );
  for (const path of [`/${locale}`, `/${locale}/bar`]) {
    assertStatic(path, manifest.routes[path]);
  }
}
assertStatic('/sitemap.xml', manifest.routes['/sitemap.xml']);
for (const [path, route] of menu) {
  assertStatic(path, route);
  for (const extension of ['html', 'rsc']) {
    assert(
      (await stat(`.next/server/app${path}.${extension}`)).size > 0,
      `Missing ${extension} output for ${path}`,
    );
  }
}
console.log(
  `Verified complete static HTML/RSC for ${menu.length} menu routes; no ISR or fallback rendering`,
);

function assertStatic(path, route) {
  assert(route, `Missing prerendered route ${path}`);
  assert.equal(route.compute, 'static', `Runtime computation at ${path}`);
  assert.equal(route.response, 'complete', `Incomplete static output at ${path}`);
  assert.equal(route.initialRevalidateSeconds, false, `Periodic revalidation at ${path}`);
}
