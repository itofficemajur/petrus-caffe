import { expect, test } from '@playwright/test';

import { getContentfulCacheOptions } from '../src/lib/contentful/cache-policy';

const locales = ['sr', 'en', 'hu', 'de', 'ru'];

for (const locale of locales) {
  test(`Bar reuses the source photo sequences in ${locale}`, async ({ page }) => {
    const response = await page.goto(`/${locale}/bar`);
    const policy = getContentfulCacheOptions(
      process.env.CONTENTFUL_ENVIRONMENT || process.env.CONTENTFUL_ENVIRONMENT_ID || 'stage',
      { NODE_ENV: 'production', VERCEL_ENV: process.env.VERCEL_ENV },
    );
    expect(response?.headers()['cache-control']).toContain(
      policy.cache === 'force-cache' ? 's-maxage=3600' : 'no-store',
    );
    const features = page.locator('[data-component="bar-feature"]');
    await expect(features).toHaveCount(3);
    const counts = [3, 2, 2];
    for (let index = 0; index < counts.length; index += 1) {
      const slides = features
        .nth(index)
        .locator('[data-component="photo-slideshow"] [data-slot="slide"]');
      await expect(slides).toHaveCount(counts[index]);
      for (const image of await slides.locator('img').all()) {
        const source = new URL((await image.getAttribute('src'))!, 'http://localhost:3102');
        expect(source.searchParams.get('url')).toMatch(/^\/images\/bar\//);
      }
      const link = features.nth(index).getByRole('link');
      const anchor = await link.getAttribute('href');
      expect(anchor).toMatch(/^#bar-group-/);
      await expect(page.locator(anchor!)).toHaveCount(1);
    }
  });
}

test('shared Bar slideshow advances after three seconds and pauses on hover', async ({ page }) => {
  await page.goto('/sr/bar');
  const slideshow = page
    .locator('[data-component="bar-feature"] [data-component="photo-slideshow"]')
    .first();
  await slideshow.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(slideshow).toHaveAttribute('data-paused', 'false');
  const slides = slideshow.locator('[data-slot="slide"]');
  await expect(slides.first()).toHaveAttribute('data-active', 'true');
  await expect(slides.nth(1)).toHaveAttribute('data-active', 'true', { timeout: 5000 });
  await slideshow.hover();
  await expect(slideshow).toHaveAttribute('data-paused', 'true');
  const active = await slideshow.locator('[data-active="true"] img').getAttribute('src');
  await page.waitForTimeout(3200);
  await expect(slideshow.locator('[data-active="true"] img')).toHaveAttribute('src', active!);
});

test('reduced motion keeps the Bar photograph static', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sr/bar');
  const slideshow = page
    .locator('[data-component="bar-feature"] [data-component="photo-slideshow"]')
    .first();
  await slideshow.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(slideshow).toHaveAttribute('data-paused', 'true');
  await expect(slideshow.locator('[data-slot="slide"]').first()).toHaveAttribute(
    'data-active',
    'true',
  );
  await expect(slideshow.locator('[data-slot="image"]').first()).toHaveCSS(
    'animation-name',
    'none',
  );
});
