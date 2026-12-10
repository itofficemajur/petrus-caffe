import { expect, test } from '@playwright/test';

const routes = [
  ['sr', 'jelovnik', 'Prikaz u mreži', 'Prikaz u listi'],
  ['en', 'menu', 'Grid view', 'List view'],
  ['hu', 'etlap', 'Rács nézet', 'Lista nézet'],
  ['de', 'speisekarte', 'Rasteransicht', 'Listenansicht'],
  ['ru', 'menyu', 'Сетка', 'Список'],
];

for (const [locale, base, gridLabel, listLabel] of routes) {
  test(`menu categories and active dessert ancestors work in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/${base}/supe-i-corbe`);
    const category = page.locator('[data-component="menu-category-page"]');
    const sidebar = page.locator('[data-component="menu-sidebar"]');
    await expect(category).toBeVisible();
    await expect(category.locator('[data-component="menu-product-card"]')).toHaveCount(2);
    await expect(sidebar.locator('a[aria-current="page"]')).toHaveCSS('color', 'rgb(171, 122, 43)');
    await page.getByRole('button', { name: gridLabel, exact: true }).click();
    await expect(category.locator('[data-menu-view="grid"]')).toBeVisible();
    await page.getByRole('button', { name: listLabel, exact: true }).click();
    await expect(category.locator('[data-menu-view="list"]')).toBeVisible();
    await page.goto(`/${locale}/${base}/deserti/kolaci-i-torte`);
    await expect(category).toBeVisible();
    const parent = sidebar.locator(`a[href="/${locale}/${base}/deserti"]`);
    await expect(parent).toHaveCSS('color', 'rgb(171, 122, 43)');
    await expect(sidebar.locator('a[aria-current="page"]')).toHaveCSS('color', 'rgb(171, 122, 43)');
    const toggle = parent.locator('..').getByRole('button');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(sidebar.locator('a[aria-current="page"]')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await expect(sidebar).toBeHidden();
  });
}

test('CMS regrouping retains previous dessert and Asian product URLs', async ({ page }) => {
  await page.goto('/sr/jelovnik/kolaci-i-torte');
  await expect(page).toHaveURL(/\/sr\/jelovnik\/deserti\/kolaci-i-torte$/);
  await page.goto('/sr/jelovnik/supe-i-corbe/ljutkasti-miso-ramen');
  await expect(page).toHaveURL(/\/sr\/jelovnik\/asian-bistro\/ljutkasti-miso-ramen$/);
  await page.goto('/sr/jelovnik/asian-bistro/bao-buns');
  await expect(page.locator('[data-component="menu-category-page"]')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bao Buns');
});

test('plain price-list groups preserve the source list presentation', async ({ page }) => {
  for (const slug of ['prilozi', 'salate', 'sosevi']) {
    await page.goto(`/sr/jelovnik/${slug}`);
    const category = page.locator('[data-component="menu-category-page"]');
    await expect(category.locator('[data-component="menu-price-item"]').first()).toBeVisible();
    await expect(page.locator('[data-component="menu-layout"]')).toHaveCount(1);
  }
});

test('published CMS photos alternate, open enlarged and preserve variant prices', async ({
  page,
}) => {
  await page.goto('/sr/jelovnik/supe-i-corbe');
  const cards = page.locator('[data-component="menu-product-card"]');
  for (const index of [0, 1]) {
    const card = cards.nth(index);
    const photo = card.locator('[data-component="menu-product-image"]');
    const image = photo.locator('img');
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0),
      )
      .toBe(true);
    const photograph = await photo.boundingBox();
    const copy = await card.locator('[data-slot="menu-card-copy"]').boundingBox();
    expect(photograph).not.toBeNull();
    expect(copy).not.toBeNull();
    expect(photograph!.x < copy!.x).toBe(index === 0);
  }
  const trigger = cards.first().getByRole('button');
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.goto('/sr/jelovnik/dorucak');
  const variants = page
    .locator('[data-component="menu-product-card"]')
    .filter({ hasText: 'Brusketi sa avokadom' });
  await expect(variants).toContainText(/1[.\s]?040\s*\/\s*1[.\s]?070/);
});
