import { expect, test } from '@playwright/test';

test('icons are public and metadata shares them across all locales', async ({ page, request }) => {
  for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
    await page.goto(`/${locale}`);
    await expect(page.locator('head link[rel="icon"][sizes="96x96"]')).toHaveAttribute(
      'href',
      '/favicon-96x96.png',
    );
    await expect(page.locator('head link[rel="apple-touch-icon"]')).toHaveAttribute(
      'href',
      '/apple-touch-icon.png',
    );
    await expect(page.locator('head link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    );
  }
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.status()).toBe(200);
  expect(await manifest.json()).toMatchObject({
    start_url: '/sr',
    icons: [
      { sizes: '192x192', purpose: 'any' },
      { sizes: '512x512', purpose: 'any' },
    ],
  });
  for (const path of [
    '/favicon.ico',
    '/apple-touch-icon.png',
    ...[16, 32, 48, 96, 192, 512].map((size) => `/favicon-${size}x${size}.png`),
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\//);
    expect((await response.body()).length).toBeGreaterThan(100);
  }
});
