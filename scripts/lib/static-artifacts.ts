import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { ResponseCacheOwner } from 'next/dist/server/lib/route-cache-key.js';
import { getRouteCacheKey } from 'next/dist/server/lib/route-cache-key.js';
import { normalizePagePath } from 'next/dist/shared/lib/page-path/normalize-page-path.js';
import { createAppPageEntryLookup } from 'next/dist/shared/lib/router/utils/app-paths.js';

export type StaticPageEntry = {
  srcRoute?: string | null;
  initialStatus?: number;
  routeType?: string;
  response?: string;
  compute?: string;
  initialRevalidateSeconds?: number | false;
  htmlSize?: number;
};

type StaticPageMetadata = {
  status?: number;
  headers?: Record<string, string | string[]>;
  postponed?: unknown;
  routeCache?: {
    key: string;
    owner: ResponseCacheOwner;
    isFallback: boolean;
  };
};

export function assertStaticPage(pathname: string, entry: StaticPageEntry) {
  assert(entry, `Missing prerendered page ${pathname}`);
  assert.equal(entry.routeType, 'page', `Unexpected static output type at ${pathname}`);
  assert.equal(entry.compute, 'static', `Runtime computation at ${pathname}`);
  assert.equal(entry.response, 'complete', `Incomplete static output at ${pathname}`);
  assert.equal(entry.initialRevalidateSeconds, false, `Periodic revalidation at ${pathname}`);
}

export async function createStaticPageReader(distDirectory = '.next') {
  const dist = resolve(distDirectory);
  const { config } = JSON.parse(await readFile(join(dist, 'required-server-files.json'), 'utf8'));
  const entries = Object.keys(
    JSON.parse(await readFile(join(dist, 'server/app-paths-manifest.json'), 'utf8')),
  );
  // Use the installed Next version's canonical source selection and cache key.
  // A parallel header slot has a different owner and cannot prove page generation.
  const selectSource = createAppPageEntryLookup(entries);
  const scoped = Boolean(config.adapterPath) && config.output !== 'export';

  return async function readStaticPage(pathname: string, entry: StaticPageEntry) {
    assertStaticPage(pathname, entry);
    const sourcePage = selectSource(entry.srcRoute ?? pathname);
    const owner: ResponseCacheOwner = {
      kind: 'APP_PAGE' as ResponseCacheOwner['kind'],
      sourceRoute: sourcePage,
    };
    const key = getRouteCacheKey(pathname, owner);
    const basePath = scoped
      ? join(dist, 'server', key)
      : join(dist, 'server/app', normalizePagePath(pathname));
    const metadata: StaticPageMetadata = JSON.parse(await readFile(`${basePath}.meta`, 'utf8'));
    assert.deepEqual(metadata.routeCache?.owner, owner, `Wrong artifact owner at ${pathname}`);
    assert.equal(metadata.routeCache?.key, key, `Wrong route cache key at ${pathname}`);
    assert.equal(metadata.routeCache?.isFallback, false, `Fallback output at ${pathname}`);
    assert(
      metadata.postponed === undefined || metadata.postponed === null,
      `Postponed rendering at ${pathname}`,
    );
    const status = metadata.status ?? entry.initialStatus ?? 200;
    if (entry.initialStatus !== undefined) {
      assert.equal(status, entry.initialStatus, `Inconsistent status at ${pathname}`);
    }
    assert([200, 307, 308].includes(status), `Unexpected menu status ${status} at ${pathname}`);
    const location = metadata.headers?.location;
    if (status !== 200) {
      assert(
        typeof location === 'string' && location.startsWith('/') && !location.startsWith('//'),
        `Missing internal redirect target at ${pathname}`,
      );
    }
    const html = `${basePath}.html`;
    const rsc = `${basePath}.rsc`;
    const [htmlStat, rscStat] = await Promise.all([stat(html), stat(rsc)]);
    assert(htmlStat.isFile() && htmlStat.size > 0, `Missing HTML output at ${pathname}: ${html}`);
    assert(rscStat.isFile() && rscStat.size > 0, `Missing RSC output at ${pathname}: ${rsc}`);
    if (entry.htmlSize !== undefined) {
      assert.equal(htmlStat.size, entry.htmlSize, `Incorrect HTML size at ${pathname}`);
    }

    return { html, rsc, status, location, sourcePage, layout: scoped ? 'scoped' : 'conventional' };
  };
}
