import { expect, test } from '@playwright/test';

for (const path of [
  '/?items/890461333441553322.shtml',
  '/sr?items%2F890461333441553322.shtml=',
  '/?utm_source=google&items%2F123.shtml=value',
  '/sr?items/123.shtml&items/456.shtml',
]) {
  test(`legacy spam returns Gone directly at ${path}`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(410);
    expect(response.headers().location).toBeUndefined();
    expect(await response.text()).toBe('Gone');
  });
}

for (const query of [
  '',
  '?utm_source=google',
  '?utm_source=google&gclid=test-click&utm_source=repeat',
  '?items=123.shtml',
  '?utm_content=items%2F123.shtml',
]) {
  test(`root preserves its locale redirect for ${query || 'no query'}`, async ({ request }) => {
    const response = await request.get(`/${query}`, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    const destination = new URL(response.headers().location, response.url());
    expect(destination.pathname).toBe('/sr');
    const expectedParams = new URLSearchParams(query);
    expectedParams.sort();
    destination.searchParams.sort();
    expect([...destination.searchParams]).toEqual([...expectedParams]);
  });
}

for (const path of [
  '/sr',
  '/sr?utm_content=items%2F123.shtml',
  '/sr?items=123.shtml',
  '/sr?items%252F123.shtml=',
  '/sr?items/abc.shtml',
  '/sr?prefixitems/123.shtml',
  '/sr?items/123.shtml.extra',
  '/en?items/123.shtml',
  '/hu?items/123.shtml',
  '/de?items/123.shtml',
  '/ru?items/123.shtml',
  '/sr/kontakt?items/123.shtml',
  '/robots.txt',
  '/sitemap.xml',
]) {
  test(`non-target request remains available at ${path}`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
  });
}

test('API and invalid locales retain their HTTP behavior', async ({ request }) => {
  for (const path of ['/api/missing', '/api/reservations', '/zz/missing']) {
    const baseline = await request.get(path, { maxRedirects: 0 });
    const response = await request.get(`${path}?items/123.shtml`, { maxRedirects: 0 });
    expect(response.status()).toBe(baseline.status());
    const location = response.headers().location;
    const baselineLocation = baseline.headers().location;
    if (baselineLocation) {
      expect(new URL(location, response.url()).pathname).toBe(
        new URL(baselineLocation, baseline.url()).pathname,
      );
    } else {
      expect(location).toBeUndefined();
    }
  }
});
