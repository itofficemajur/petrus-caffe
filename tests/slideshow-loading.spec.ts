import { expect, test } from '@playwright/test';

test('offscreen slides wait for proximity and keep their source order', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sr/bar');
  const last = page.locator('[data-component="photo-slideshow"]').last();
  const slides = last.locator('[data-slot="slide"]');
  await expect(slides).toHaveCount(2);
  await expect(last.locator('img')).toHaveCount(1);
  await last.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(last.locator('img')).toHaveCount(2);
  await expect(slides.nth(1).locator('img')).toHaveAttribute('data-decoded', 'true');
});

test('slow next image never replaces a decoded frame with an empty frame', async ({ page }) => {
  test.setTimeout(45000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/_next/image?**', async (route) => {
    const source = new URL(route.request().url()).searchParams.get('url') || '';
    if (source.endsWith('/kokteli-2-parallax-img.webp')) {
      await new Promise((resolve) => setTimeout(resolve, 7000));
    }
    await route.continue();
  });
  await page.goto('/sr/bar');
  const slideshow = page.locator('[data-component="photo-slideshow"]').first();
  await slideshow.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(slideshow.locator('[data-index="0"] img')).toHaveAttribute('data-decoded', 'true');
  await expect(slideshow).toHaveAttribute('data-paused', 'false');
  await page.evaluate(() => {
    const samples: { ready: boolean; height: number; width: number }[] = [];
    Object.assign(window, { frameSamples: samples, recordFrames: true });
    const sample = () => {
      if (!(window as unknown as { recordFrames: boolean }).recordFrames) {
        return;
      }
      const root = document.querySelector('[data-component="photo-slideshow"]')!;
      const image = root.querySelector('[data-active="true"] img') as HTMLImageElement | null;
      const box = root.getBoundingClientRect();
      samples.push({
        ready: Boolean(image?.complete && image.naturalWidth > 0),
        height: box.height,
        width: box.width,
      });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.waitForTimeout(3500);
  await expect(slideshow.locator('[data-index="0"]')).toHaveAttribute('data-active', 'true');
  await expect(slideshow.locator('[data-index="1"] img')).toHaveAttribute('data-decoded', 'true', {
    timeout: 15000,
  });
  await expect(slideshow.locator('[data-index="1"]')).toHaveAttribute('data-active', 'true', {
    timeout: 10000,
  });
  await expect(slideshow.locator('[data-index="0"] img')).toHaveCount(1);
  await page.waitForTimeout(1900);
  const samples = await page.evaluate(() => {
    const probe = window as unknown as {
      recordFrames: boolean;
      frameSamples: { ready: boolean; height: number; width: number }[];
    };
    probe.recordFrames = false;

    return probe.frameSamples;
  });
  expect(samples.length).toBeGreaterThan(100);
  expect(samples.every((sample) => sample.ready)).toBe(true);
  expect(new Set(samples.map((sample) => `${sample.width}x${sample.height}`)).size).toBe(1);
});

test('focus, hidden tabs and reduced motion pause preparation and playback', async ({ page }) => {
  await page.goto('/sr/bar');
  const slideshow = page.locator('[data-component="photo-slideshow"]').first();
  await slideshow.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await slideshow.evaluate((element) => {
    element.tabIndex = 0;
    element.focus();
  });
  await expect(slideshow).toHaveAttribute('data-paused', 'true');
  const active = await slideshow.locator('[data-active="true"]').getAttribute('data-index');
  await page.waitForTimeout(3200);
  await expect(slideshow.locator('[data-active="true"]')).toHaveAttribute('data-index', active!);
  await slideshow.evaluate((element) => element.blur());
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(slideshow).toHaveAttribute('data-paused', 'true');
  await page.waitForTimeout(3200);
  await expect(slideshow.locator('[data-active="true"]')).toHaveAttribute('data-index', active!);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(slideshow).toHaveAttribute('data-paused', 'true');
  await expect(slideshow.locator('[data-active="true"]')).toHaveAttribute('data-index', active!);
});
