import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { expect, test } from '@playwright/test';
import { getRouteCacheKey } from 'next/dist/server/lib/route-cache-key';

import { createStaticPageReader, type StaticPageEntry } from '../scripts/lib/static-artifacts';

const pathname = '/de/menu/asian-bistro';
const sourcePage = '/[locale]/menu/[...segments]/page';
const headerPage = '/[locale]/@header/menu/[...segments]/page';
const entry: StaticPageEntry = {
  srcRoute: '/[locale]/menu/[...segments]',
  routeType: 'page',
  response: 'complete',
  compute: 'static',
  initialRevalidateSeconds: false,
  htmlSize: 15,
};

async function fixture(scoped: boolean) {
  const dist = await mkdtemp(join(tmpdir(), 'petrus-static-artifacts-'));
  await mkdir(join(dist, 'server'), { recursive: true });
  await writeFile(
    join(dist, 'required-server-files.json'),
    JSON.stringify({ config: { adapterPath: scoped ? '/adapter.js' : undefined } }),
  );
  await writeFile(
    join(dist, 'server/app-paths-manifest.json'),
    JSON.stringify({ [headerPage]: 'header.js', [sourcePage]: 'page.js' }),
  );
  const owner = {
    kind: 'APP_PAGE' as Parameters<typeof getRouteCacheKey>[1]['kind'],
    sourceRoute: sourcePage,
  };
  const key = getRouteCacheKey(pathname, owner);
  const base = scoped ? join(dist, 'server', key) : join(dist, 'server/app', pathname);
  await mkdir(dirname(base), { recursive: true });
  const metadata = {
    routeCache: { key, owner, isFallback: false },
    headers: {} as Record<string, string>,
    status: 200,
    postponed: undefined as string | undefined,
  };
  await writeFile(`${base}.html`, '<h1>Bistro</h1>');
  await writeFile(`${base}.rsc`, 'complete-rsc');
  await writeFile(`${base}.meta`, JSON.stringify(metadata));

  return { dist, base, metadata, read: await createStaticPageReader(dist) };
}

for (const scoped of [false, true]) {
  test(`verifies canonical content and redirects in ${scoped ? 'adapter' : 'local'} output`, async () => {
    const output = await fixture(scoped);
    try {
      const page = await output.read(pathname, entry);
      expect(page.status).toBe(200);
      expect(page.sourcePage).toBe(sourcePage);
      expect(page.layout).toBe(scoped ? 'scoped' : 'conventional');
      output.metadata.status = 308;
      output.metadata.headers.location = '/de/speisekarte/deserti/palacinke';
      await writeFile(`${output.base}.meta`, JSON.stringify(output.metadata));
      const redirect = await output.read(pathname, { ...entry, initialStatus: 308 });
      expect(redirect.location).toBe('/de/speisekarte/deserti/palacinke');
    } finally {
      await rm(output.dist, { recursive: true, force: true });
    }
  });
}

for (const missing of ['html', 'rsc', 'meta']) {
  test(`rejects missing canonical ${missing} even when a header slot output exists`, async () => {
    const output = await fixture(true);
    try {
      const headerOwner = { ...output.metadata.routeCache.owner, sourceRoute: headerPage };
      const headerBase = join(output.dist, 'server', getRouteCacheKey(pathname, headerOwner));
      await mkdir(dirname(headerBase), { recursive: true });
      await writeFile(`${headerBase}.html`, '<h1>Bistro</h1>');
      await writeFile(`${headerBase}.rsc`, 'header-only-rsc');
      await rm(`${output.base}.${missing}`);
      await expect(output.read(pathname, entry)).rejects.toThrow();
    } finally {
      await rm(output.dist, { recursive: true, force: true });
    }
  });
}

for (const invalid of ['owner', 'postponed', 'fallback', 'redirect', 'size', 'dynamic']) {
  test(`rejects ${invalid} output rather than accepting a static shell`, async () => {
    const output = await fixture(true);
    try {
      if (invalid === 'owner') {
        output.metadata.routeCache.owner.sourceRoute = headerPage;
      }
      if (invalid === 'postponed') {
        output.metadata.postponed = 'resume-state';
      }
      if (invalid === 'fallback') {
        output.metadata.routeCache.isFallback = true;
      }
      if (invalid === 'redirect') {
        output.metadata.status = 308;
      }
      if (invalid === 'size') {
        await writeFile(`${output.base}.html`, '');
      }
      await writeFile(`${output.base}.meta`, JSON.stringify(output.metadata));
      const pageEntry = invalid === 'dynamic' ? { ...entry, compute: 'dynamic' } : entry;
      await expect(output.read(pathname, pageEntry)).rejects.toThrow();
    } finally {
      await rm(output.dist, { recursive: true, force: true });
    }
  });
}
