import { expect, test } from '@playwright/test';

const routes = [
  ['sr', 'jelovnik'],
  ['en', 'menu'],
  ['hu', 'etlap'],
  ['de', 'speisekarte'],
  ['ru', 'menyu'],
];

for (const [locale, menu] of routes) {
  test(`breakfast preserves the source layout and menu navigation in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/${menu}/dorucak`);
    const breakfast = page.locator('[data-component="breakfast-page"]');
    await expect(breakfast).toBeVisible();
    await expect(breakfast.getByRole('heading', { level: 1 })).toBeVisible();
    for (const width of [1440, 900, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      const dividers = breakfast.locator('[data-component="menu-divider"][data-compact="false"]');
      expect(await dividers.count()).toBeGreaterThan(1);
      for (const divider of await dividers.all()) {
        const offset = await divider.evaluate((element) => {
          const section = element.closest('section[aria-labelledby]');
          const heading =
            section?.querySelector('h2') ??
            document.querySelector('[data-component="breakfast-page"] h1');

          return Math.abs(
            element
              .querySelector('[data-component="ornamental-divider"]')!
              .firstElementChild!.getBoundingClientRect().left -
              heading!.getBoundingClientRect().left,
          );
        });
        expect(offset).toBeLessThanOrEqual(1);
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });

    await expect(page.locator('[data-component="breakfast-eggs"]')).toBeVisible();
    await expect(breakfast.locator('[data-component="menu-product-card"]')).toHaveCount(4);
    await expect(
      page.locator('[data-component="menu-sidebar"] a[aria-current="page"]'),
    ).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    for (const image of await breakfast.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate(
            (element: HTMLImageElement) => element.complete && element.naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('[data-component="menu-sidebar"]')).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test('root redirects to Serbian and invalid locales remain 404', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/sr$/);
  const response = await page.goto('/xx/jelovnik/dorucak');
  expect(response?.status()).toBe(404);
  const missingCategory = await page.goto('/sr/jelovnik/nonexistent-menu-category');
  expect(missingCategory?.status()).toBe(404);
});

test('food navigation expands categories and restores focus after mobile dismissal', async ({
  page,
}) => {
  await page.goto('/sr/jelovnik/dorucak');
  const sidebar = page.locator('[data-component="menu-sidebar"]');
  const toggle = sidebar.getByRole('button').first();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page.getByRole('button', { name: 'Otvori jelovnik', exact: true });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('menu route layout wraps the index, categories and product pages once', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/sr/jelovnik');
  const wrapper = page.locator('[data-component="menu-layout"]');
  const sidebar = page.locator('[data-component="menu-sidebar"]');
  await expect(wrapper).toHaveCount(1);
  await expect(sidebar).toBeVisible();
  const links = sidebar.locator('a[href^="/sr/jelovnik/"]');
  const categoryUrls = await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('href')!),
  );
  expect(categoryUrls.length).toBeGreaterThan(1);
  for (const url of categoryUrls) {
    await page.goto(url);
    await expect(wrapper).toHaveCount(1);
    await expect(sidebar).toBeVisible();
    await expect(sidebar.locator('a[aria-current="page"]')).toHaveCount(1);
  }
  await page.goto('/sr/jelovnik/dorucak');
  await page.locator('[data-component="menu-product-card"] a').first().click();
  await expect(wrapper).toHaveCount(1);
  await expect(sidebar).toBeVisible();
  await expect(page.locator('[data-component="breakfast-page"]')).toHaveCount(0);
});
