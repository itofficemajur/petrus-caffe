import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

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

const snapshotPath = resolve('.contentful-build/content.json');
assert((await stat(snapshotPath)).size > 0, 'Missing Contentful deployment snapshot');
const serverDirectory = resolve('.next/server/app');
const appRoutes = JSON.parse(await readFile('.next/app-path-routes-manifest.json', 'utf8'));
const traces = (await readdir(serverDirectory, { recursive: true })).filter((file) =>
  file.endsWith('.nft.json'),
);
assert(traces.length > 0, 'Missing application server file traces');
let runtimeTraceCount = 0;
for (const file of traces) {
  const appPath = `/${file.replaceAll('\\', '/').replace(/\.js\.nft\.json$/, '')}`;
  const route = appRoutes[appPath];
  assert(route, `Unknown application server trace ${file}`);
  // Next intentionally skips custom includes for fully static, non-runtime outputs.
  if (
    manifest.routes[route]?.compute === 'static' &&
    manifest.routes[route]?.response === 'complete'
  ) {
    continue;
  }
  const tracePath = resolve(serverDirectory, file);
  const trace = JSON.parse(await readFile(tracePath, 'utf8'));
  assert(
    trace.files.some((entry) => resolve(dirname(tracePath), entry) === snapshotPath),
    `Contentful snapshot is missing from server deployment trace ${file}`,
  );
  runtimeTraceCount++;
}
assert(runtimeTraceCount > 0, 'Missing application runtime server traces');
console.log(
  `Verified Contentful snapshot packaging in all ${runtimeTraceCount} application runtime server traces`,
);

function assertStatic(path, route) {
  assert(route, `Missing prerendered route ${path}`);
  assert.equal(route.compute, 'static', `Runtime computation at ${path}`);
  assert.equal(route.response, 'complete', `Incomplete static output at ${path}`);
  assert.equal(route.initialRevalidateSeconds, false, `Periodic revalidation at ${path}`);
}
