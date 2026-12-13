import { expect, test } from '@playwright/test';

for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  test(`mobile drawers keep content inset and restore focus in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}`);
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const kind of ['food', 'navigation']) {
        const trigger = page.locator(
          `[data-component="mobile-drawer-trigger"][data-drawer-kind="${kind}"]`,
        );
        await trigger.click();
        const drawer = page.getByRole('dialog');
        await expect(drawer).toBeVisible();
        const header = drawer.locator('[data-slot="mobile-drawer-header"]');
        const title = header.getByRole('heading');
        await expect(title).toBeVisible();
        await expect
          .poll(async () => {
            const frame = await drawer.boundingBox();
            const heading = await title.boundingBox();
            const close = await header.getByRole('button').boundingBox();
            const phone = await drawer.locator('a[href^="tel:"]').boundingBox();

            return Math.min(
              heading!.x - frame!.x,
              frame!.x + frame!.width - close!.x - close!.width,
              frame!.x + frame!.width - phone!.x - phone!.width,
              phone!.x - frame!.x,
            );
          })
          .toBeGreaterThanOrEqual(15);
        const body = drawer.locator('[data-slot="mobile-drawer-body"]');
        const insets = await body.evaluate((element) => {
          const css = getComputedStyle(element);

          return [parseFloat(css.paddingLeft), parseFloat(css.paddingRight)];
        });
        expect(insets.every((value) => value >= 16)).toBe(true);
        await page.keyboard.press('Escape');
        await expect(drawer).toBeHidden();
        await expect(trigger).toBeFocused();
      }
    }
  });
}
