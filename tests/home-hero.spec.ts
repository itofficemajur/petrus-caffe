import { expect, test } from '@playwright/test';

for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  test(`hero emblem stays centered and contained in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const hero = page.locator('[data-component="home-hero"]');
    const emblem = hero.locator('[data-slot="hero-emblem"]');
    for (const [width, height] of [
      [1440, 1000],
      [900, 1000],
      [390, 844],
      [844, 390],
      [1920, 600],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(emblem).toBeVisible();
      const frame = await hero.boundingBox();
      const ornament = await emblem.boundingBox();
      expect(
        Math.abs(ornament!.x + ornament!.width / 2 - frame!.x - frame!.width / 2),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(ornament!.y + ornament!.height / 2 - frame!.y - frame!.height / 2),
      ).toBeLessThanOrEqual(1);
      expect(ornament!.width).toBeLessThanOrEqual(400);
      expect(ornament!.height).toBeLessThan(frame!.height);
      expect(ornament!.width).toBeLessThan(frame!.width);
    }
  });
}
