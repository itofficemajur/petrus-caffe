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
    await expect(page).toHaveTitle(/ \| (Petrus|Ресторан Petrus)/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
    await page.evaluate(() => document.fonts.ready);
    const groupTriggers = sidebar.locator('button[aria-controls]:not([aria-label])');
    await expect(groupTriggers).toHaveCount(2);
    for (const trigger of await groupTriggers.all()) {
      const offset = await trigger.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element.firstChild!);
        const text = range.getBoundingClientRect();
        const button = element.getBoundingClientRect();

        return Math.abs(text.left + text.width / 2 - (button.left + button.width / 2));
      });
      expect(offset).toBeLessThanOrEqual(1);
    }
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
  await trigger.hover();
  await expect(trigger).toHaveCSS('cursor', 'pointer');
  await expect(trigger).not.toHaveCSS('box-shadow', 'none');
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const photo = dialog.locator('img');
  const box = await photo.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(Math.abs(box!.x + box!.width / 2 - viewport!.width / 2)).toBeLessThanOrEqual(1);
  expect(Math.abs(box!.y + box!.height / 2 - viewport!.height / 2)).toBeLessThanOrEqual(1);
  const share = dialog.getByRole('button', { name: 'Podeli fotografiju' });
  await share.click();
  await expect(dialog.getByRole('button', { name: 'Kopiraj link' })).toBeVisible();
  await share.click();
  const fullscreen = dialog.getByRole('button', { name: 'Ceo ekran' });
  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  const zoom = dialog.getByRole('button', { name: 'Uvećaj fotografiju' });
  await zoom.click();
  await expect(dialog.getByRole('button', { name: 'Umanji fotografiju' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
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

test('menu metadata follows language and cards stack with the mobile header', async ({ page }) => {
  await page.goto('/sr/jelovnik/supe-i-corbe');
  await expect(page).toHaveTitle('Supe & čorbe | Petrus Restoran | Novi sad');
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  expect(description).toBeTruthy();
  await page.setViewportSize({ width: 1199, height: 900 });
  const card = page.locator('[data-component="menu-product-card"]').first();
  const photo = await card.locator('[data-slot="menu-image"]').boundingBox();
  const copy = await card.locator('[data-slot="menu-card-copy"]').boundingBox();
  expect(photo).not.toBeNull();
  expect(copy).not.toBeNull();
  expect(copy!.y).toBeGreaterThanOrEqual(photo!.y + photo!.height);
  await page.getByRole('button', { name: 'Otvori jelovnik', exact: true }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.locator('a[href="/sr/bar"]')).toHaveCount(0);
  await expect(drawer.locator('a[href="/sr/jelovnik/dorucak"]')).toBeVisible();
});

for (const [locale, base] of routes) {
  test(`artisan cakes show copy above the full photograph in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}/${base}/deserti/kolaci-i-torte`);
    const artisan = page.locator('[data-component="menu-artisan-cakes"]');
    await expect(artisan).toBeVisible();
    const description = artisan.locator('p').first();
    await expect(description).toHaveCSS('font-style', 'italic');
    await expect(description).toHaveCSS('color', 'rgb(171, 122, 43)');
    const photo = artisan.locator('[data-component="menu-product-image"]');
    const image = photo.locator('img');
    await expect(image).toHaveCSS('object-fit', 'contain');
    const copyBounds = await description.boundingBox();
    const photoBounds = await photo.boundingBox();
    const articleBounds = await artisan.boundingBox();
    expect(photoBounds!.y).toBeGreaterThan(copyBounds!.y + copyBounds!.height);
    expect(photoBounds!.width).toBeGreaterThan(articleBounds!.width * 0.8);
    await photo.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(photo).toBeFocused();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(image).toHaveCSS('object-fit', 'contain');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

for (const [locale, base] of routes) {
  test(`shared pancake photograph and aligned prices follow responsive columns in ${locale}`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/${base}/deserti/palacinke`);
    const group = page.locator('[data-component="menu-pancakes"]');
    const cards = group.locator('[data-component="menu-product-card"]');
    const photo = group.locator('[data-component="menu-product-image"]');
    await expect(cards).toHaveCount(4);
    await expect(photo).toHaveCount(1);
    await expect(photo.locator('img')).toHaveCSS('object-fit', 'contain');
    await page.evaluate(() => document.fonts.ready);

    for (const [width, columns] of [
      [1440, 4],
      [900, 2],
      [390, 1],
    ]) {
      await page.setViewportSize({ width, height: 1000 });
      const categoryBounds = await page
        .locator('[data-component="menu-category-page"]')
        .boundingBox();
      const listBounds = await page
        .locator('[data-component="menu-price-item"]')
        .first()
        .boundingBox();
      expect(listBounds!.x - categoryBounds!.x).toBeGreaterThanOrEqual(10);
      expect(
        categoryBounds!.x + categoryBounds!.width - listBounds!.x - listBounds!.width,
      ).toBeGreaterThanOrEqual(10);
      const photoBounds = await photo.boundingBox();
      const firstBounds = await cards.first().boundingBox();
      expect(firstBounds!.y).toBeGreaterThan(photoBounds!.y + photoBounds!.height);
      for (let start = 0; start < 4; start += columns) {
        const row = await Promise.all(
          Array.from({ length: columns }, (_, index) => cards.nth(start + index).boundingBox()),
        );
        const lines = await Promise.all(
          Array.from({ length: columns }, (_, index) =>
            cards
              .nth(start + index)
              .locator('[data-slot="menu-price-divider"]')
              .boundingBox(),
          ),
        );
        for (let index = 0; index < columns; index++) {
          expect(Math.abs(row[index]!.y - row[0]!.y)).toBeLessThanOrEqual(1);
          expect(Math.abs(lines[index]!.y - lines[0]!.y)).toBeLessThanOrEqual(1);
          await expect(cards.nth(start + index).locator('[data-slot="menu-card-copy"]')).toHaveCSS(
            'border-top-width',
            '0px',
          );
        }
        if (start + columns < 4) {
          const next = await cards.nth(start + columns).boundingBox();
          expect(next!.y).toBeGreaterThan(row[0]!.y);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
  });
}
