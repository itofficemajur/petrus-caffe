import { expect, test } from '@playwright/test';

const routes = ['/sr/jelovnik', '/en/menu', '/hu/etlap', '/de/speisekarte', '/ru/menyu'];

for (const base of routes) {
  test(`dish metadata and JSON-LD agree with canonical URL at ${base}`, async ({ page }) => {
    // Localized dish slugs can differ: discover the actual product URL from the sitemap.
    const sitemap = await page.request.get('/sitemap.xml');
    expect(sitemap.ok()).toBeTruthy();
    const xml = await sitemap.text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    const locale = base.split('/')[1];
    const productUrl = urls.find(
      (url) => url.includes(`${base}/asian-bistro/`) && url.split('/').length >= 7,
    );
    expect(productUrl, `Missing dish URL for ${locale}`).toBeTruthy();
    await page.goto(new URL(productUrl!).pathname);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe(productUrl);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', productUrl!);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https?:/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    const data = await page.locator('script[type="application/ld+json"]').allTextContents();
    const nodes = data.flatMap((json) => {
      const value = JSON.parse(json);

      return Array.isArray(value) ? value : (value['@graph'] ?? [value]);
    });
    expect(nodes.find((node) => node['@type'] === 'Restaurant')).toBeTruthy();
    expect(nodes.find((node) => node['@type'] === 'WebSite')).toBeTruthy();
    expect(nodes.find((node) => node['@type'] === 'MenuItem')?.url).toBe(canonical);
    expect(nodes.find((node) => node['@type'] === 'BreadcrumbList')).toBeTruthy();
  });
}

test('root redirect and invalid locale retain correct HTTP behavior', async ({ request }) => {
  const root = await request.get('/', { maxRedirects: 0 });
  expect(root.status()).toBe(308);
  expect(root.headers().location).toMatch(/\/sr$/);
  const missing = await request.get('/zz/missing');
  expect(missing.status()).toBe(404);
});

for (const language of ['sr-RS,sr;q=0.9', 'en-US,en;q=0.9']) {
  test(`root permanently redirects to Serbian with Accept-Language ${language}`, async ({
    request,
  }) => {
    const response = await request.get('/', {
      maxRedirects: 0,
      headers: { 'Accept-Language': language, Cookie: 'NEXT_LOCALE=en' },
    });
    expect(response.status()).toBe(308);
    expect(new URL(response.headers().location, response.url()).pathname).toBe('/sr');
  });
}

for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  test(`direct homepage and canonical remain available in ${locale}`, async ({ request }) => {
    const response = await request.get(`/${locale}`, {
      maxRedirects: 0,
      headers: { 'Accept-Language': 'en-US', Cookie: 'NEXT_LOCALE=en' },
    });
    expect(response.status()).toBe(200);
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBeTruthy();
    const firstUrl = (await sitemap.text()).match(/<loc>([^<]+)<\/loc>/)?.[1];
    expect(firstUrl).toBeTruthy();
    const origin = new URL(firstUrl!).origin;
    expect(await response.text()).toContain(`<link rel="canonical" href="${origin}/${locale}"`);
  });
}
