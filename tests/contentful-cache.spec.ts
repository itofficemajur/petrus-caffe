import { expect, test } from '@playwright/test';

import { getContentfulCacheOptions } from '../src/lib/contentful/cache-policy';

for (const cms of ['production', 'master']) {
  test(`production CMS ${cms} revalidates hourly`, () => {
    expect(
      getContentfulCacheOptions(cms, { NODE_ENV: 'production', VERCEL_ENV: 'production' }),
    ).toEqual({ cache: 'force-cache', next: { revalidate: 3600 } });
    expect(getContentfulCacheOptions(cms, { NODE_ENV: 'production' })).toEqual({
      cache: 'force-cache',
      next: { revalidate: 3600 },
    });
  });
}

for (const deployment of [undefined, 'production', 'preview', 'development']) {
  test(`stage CMS bypasses caching in a production build on ${deployment ?? 'standalone hosting'}`, () => {
    expect(
      getContentfulCacheOptions('stage', { NODE_ENV: 'production', VERCEL_ENV: deployment }),
    ).toEqual({ cache: 'no-store' });
  });
}

for (const deployment of ['preview', 'development']) {
  test(`${deployment} bypasses caching even with production CMS credentials`, () => {
    expect(
      getContentfulCacheOptions('production', { NODE_ENV: 'production', VERCEL_ENV: deployment }),
    ).toEqual({ cache: 'no-store' });
  });
}

test('local development bypasses caching', () => {
  expect(getContentfulCacheOptions('production', { NODE_ENV: 'development' })).toEqual({
    cache: 'no-store',
  });
});
