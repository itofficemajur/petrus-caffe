import { expect, test } from '@playwright/test';

for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  test(`Bar renders a complete continuous page in ${locale}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}/bar`);
    const bar = page.locator('[data-component="bar-page"]');
    await expect(bar.locator('h1')).toBeVisible();
    await expect(bar.locator('[data-depth="0"]')).toHaveCount(3);
    expect(await bar.locator('[data-drink-id]').count()).toBeGreaterThan(200);
    expect(await bar.locator('[data-bar-group]').count()).toBeGreaterThan(50);
    await expect(bar.getByRole('tab')).toHaveCount(0);
    await expect(bar.getByRole('button', { expanded: false })).toHaveCount(0);
    await expect(bar.locator('[data-component="bar-feature"]')).toHaveCount(3);
    const features = bar.locator('[data-component="bar-feature"]');
    for (let index = 0; index < 3; index++) {
      const feature = features.nth(index);
      const panel = feature.locator('[data-slot="panel"]');
      expect(
        await panel.evaluate((element) => getComputedStyle(element, '::before').backgroundColor),
      ).toBe('rgba(255, 255, 255, 0.5)');
      expect(
        await panel.evaluate((element) => getComputedStyle(element).backgroundImage),
      ).toContain('Marble-Seamless-Texture.webp');
      const photoBounds = await feature.locator('[data-slot="feature-media"]').boundingBox();
      const panelBounds = await panel.boundingBox();
      expect(index % 2 ? photoBounds!.x > panelBounds!.x : photoBounds!.x < panelBounds!.x).toBe(
        true,
      );
    }
    const offerLink = bar.locator('[data-component="bar-feature"] a').first();
    await offerLink.click();
    await expect(page).toHaveURL(/#bar-group-/);
    const hero = bar.locator('img').first();
    await expect(hero).toHaveAttribute('fetchpriority', 'high');
    expect(await hero.getAttribute('loading')).not.toBe('lazy');
    expect(decodeURIComponent((await hero.getAttribute('src'))!)).toContain('images.ctfassets.net');
    await expect(page.locator('link[rel="preload"][as="image"]')).not.toHaveCount(0);
    await bar.locator('[data-drink-id]').last().scrollIntoViewIfNeeded();
    await expect(bar.locator('[data-drink-id]').last()).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/${locale}/bar(?:#bar-group-.*)?$`));
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${locale}: ${width}px`,
      ).toBe(true);
    }
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}

test('initial unrelated routes receive both complete menu and Bar data', async ({
  request,
  page,
}) => {
  const response = await request.get('/sr/kontakt');
  const html = await response.text();
  // The global providers serialize both graphs on an initial request, rather than fetching Bar on its page only.
  expect(html).toContain('7BX88KIxwsNzDB6Zjd6pmT');
  expect(html).toContain('grilovan-pileci-file-natur');
  const externalCalls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('contentful.com')) {
      externalCalls.push(request.url());
    }
  });
  await page.goto('/sr/kontakt');
  await page.getByRole('banner').getByRole('link', { name: 'Bar', exact: true }).click();
  await expect(page.locator('[data-component="bar-page"] [data-depth="0"]')).toHaveCount(3);
  expect(externalCalls).toEqual([]);
});

test('production Bar headings keep their independent columns and full-width bands', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sr/bar');
  const group = (id: string) => page.locator(`[data-bar-group="${id}"]`);
  const classics = await group('j3j6Ce04T6S8zURj34MEV').boundingBox();
  const others = await group('5bcv3NhiYyqYkhbOy3CzRM').boundingBox();
  const classicCocktails = await group('6kyjj2nhcWWqV2MnaeDZeV').boundingBox();
  expect(Math.abs(classics!.y - others!.y)).toBeLessThan(2);
  expect(others!.x).toBeGreaterThan(classics!.x + classics!.width);
  expect(classicCocktails!.x).toBe(classics!.x);
  expect(classicCocktails!.y).toBeGreaterThan(classics!.y + classics!.height - 1);
  const glass = await group('71a6oOEcNLCF9HlH8jMmn7').boundingBox();
  const bottles = await group('1QBJc8PjrgIFLlF2uywQIT').boundingBox();
  expect(glass!.width).toBeGreaterThan(1200);
  expect(bottles!.y).toBeGreaterThan(glass!.y + glass!.height - 1);
  for (const id of [
    '19qjOzbziFl51KS2YarS7q',
    '5ajcOsTfcIpTzH0L4UhCTv',
    '7EUdslVkfFo85v5u9LCyrx',
    '7oVKXaNOEe9XAEH4qFVHUP',
  ]) {
    expect((await group(id).boundingBox())!.width).toBeGreaterThan(1100);
  }
  const variety = group('c2X8H9rUOCt3LG3wmy7UQ');
  await expect(variety).toHaveAttribute('data-heading-style', 'plain');
  await expect(variety.locator(':scope > [aria-hidden="true"]')).toHaveCount(0);
  const drinkIds = await page
    .locator('[data-drink-id]')
    .evaluateAll((items) => items.map((item) => item.getAttribute('data-drink-id')));
  expect(new Set(drinkIds).size).toBe(drinkIds.length);
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileClassics = await group('j3j6Ce04T6S8zURj34MEV').boundingBox();
  const mobileOthers = await group('5bcv3NhiYyqYkhbOy3CzRM').boundingBox();
  expect(mobileClassics!.x).toBe(mobileOthers!.x);
  expect(mobileOthers!.y).toBeGreaterThan(mobileClassics!.y);
});

test('Serbian cocktail offer matches the owner-confirmed groups, recipes and paired prices', async ({
  page,
}) => {
  const { default: offer } = await import('../migration/cocktail-import.json', {
    with: { type: 'json' },
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sr/bar');
  const card = page.locator(`[data-bar-group="${offer.rootId}"]`);
  await expect(card.locator('[data-drink-id]')).toHaveCount(41);
  expect(await card.locator('h3').allTextContents()).toEqual(
    offer.groups.map((group) => group.title),
  );
  for (const group of offer.groups) {
    const section = card.locator(`[data-bar-group="${group.id}"]`);
    const drinks = section.locator('[data-drink-id]');
    await expect(drinks).toHaveCount(group.drinks.length);
    for (const [index, drink] of group.drinks.entries()) {
      const article = drinks.nth(index);
      await expect(article.getByRole('heading')).toHaveText(drink.title);
      await expect(article).toContainText(drink.descriptionSR);
      const prices = [drink.price];
      if ('priceAlternative' in drink && drink.priceAlternative !== undefined) {
        prices.push(drink.priceAlternative);
      }
      await expect(article.locator('[data-slot="price"]')).toHaveText(`${prices.join('/')} RSD`);
    }
  }
});
