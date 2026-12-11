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
    await expect(page.getByRole('button', { name: gridLabel, exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: listLabel, exact: true })).toHaveCount(0);
    await page.goto(`/${locale}/${base}/deserti/kolaci-i-torte`);
    await expect(category).toBeVisible();
    const parent = sidebar.locator('button[aria-controls][data-active="true"]');
    await expect(sidebar.locator(`a[href="/${locale}/${base}/deserti"]`)).toHaveCount(0);
    await expect(parent).toHaveCSS('color', 'rgb(171, 122, 43)');
    await expect(sidebar.locator('a[aria-current="page"]')).toHaveCSS('color', 'rgb(171, 122, 43)');
    const toggle = parent;
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(new RegExp(`/${base}/deserti/kolaci-i-torte$`));
    await toggle.click();
    await expect(sidebar.locator('a[aria-current="page"]')).toBeVisible();
    await sidebar.locator(`a[href="/${locale}/${base}/deserti/sladoled"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${base}/deserti/sladoled$`));
    await expect(category.locator('h1')).toHaveCount(1);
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

test('meat heading expands the menu without navigating', async ({ page }) => {
  await page.goto('/sr/jelovnik/dorucak');
  const sidebar = page.locator('[data-component="menu-sidebar"]');
  const meat = sidebar.getByRole('button', { name: /^Mes[oa]$/ });
  await meat.click();
  await expect(meat).toHaveAttribute('aria-expanded', 'true');
  await expect(page).toHaveURL(/\/dorucak$/);
  const white = sidebar.locator('a[href="/sr/jelovnik/mesa/bela-mesa"]');
  await expect(white).toBeVisible();
  await white.click();
  await expect(page).toHaveURL(/\/mesa\/bela-mesa$/);
  await expect(meat).toHaveCSS('color', 'rgb(171, 122, 43)');
  await meat.click();
  await expect(meat).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/\/mesa\/bela-mesa$/);
});

test('Asian Bistro is a direct link with three inline Bao dishes and separate noodles', async ({
  page,
}) => {
  await page.goto('/sr/jelovnik/dorucak');
  const sidebar = page.locator('[data-component="menu-sidebar"]');
  const asian = sidebar.locator('a[href="/sr/jelovnik/asian-bistro"]');
  await expect(asian.locator('..').getByRole('button')).toHaveCount(0);
  await expect(sidebar.locator('a[href="/sr/jelovnik/asian-bistro/bao-buns"]')).toHaveCount(0);
  await asian.click();
  await expect(page).toHaveURL(/\/asian-bistro$/);
  const bao = page.locator('section[aria-labelledby="menu-group-5Pe5ci4OO3bFIG5jVPKEVu"]');
  await expect(bao.locator('[data-component="menu-product-card"]')).toHaveCount(3);
  await expect(bao).toContainText('Thai Pork Bao');
  await expect(bao).toContainText('Korean BBQ Chicken Bao');
  await expect(bao).toContainText('Tokyo Beef Bao');
  await expect(bao).not.toContainText('Spicy nudle');
  const noodles = page
    .locator('[data-component="menu-product-card"]')
    .filter({ hasText: 'Spicy nudle' });
  await expect(noodles).toBeVisible();
  await expect(noodles).toHaveAttribute('data-image-first', 'true');
  await expect(noodles.locator('a')).toHaveAttribute('href', /\/asian-bistro\/[^/]+$/);
});
