import { expect, test } from '@playwright/test';

for (const [locale, base] of [
  ['sr', 'jelovnik'],
  ['en', 'menu'],
  ['hu', 'etlap'],
  ['de', 'speisekarte'],
  ['ru', 'menyu'],
]) {
  test(`all menu entry links open breakfast in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator(`a[href="/${locale}/${base}"]`)).toHaveCount(0);
    const entry = `/${locale}/${base}/dorucak`;
    expect(await page.locator(`a[href="${entry}"]`).count()).toBeGreaterThanOrEqual(3);
    await page.locator('header').locator(`a[href="${entry}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${entry}$`));
    await expect(page.locator('[data-component="breakfast-page"]')).toBeVisible();
    await expect(page.locator(`header a[href="${entry}"]:not([hreflang])`)).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.goto(`/${locale}/${base}`);
    await expect(page).toHaveURL(new RegExp(`${entry}$`));
  });
}
