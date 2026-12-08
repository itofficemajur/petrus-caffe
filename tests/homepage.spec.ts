import { expect, test } from '@playwright/test';

test('migrated homepage uses original content and local media', async ({ page }, testInfo) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith('http://localhost:3102')) {
      external.push(request.url());
    }
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sr');
  await expect(page.locator('[sx]')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.locator('[data-component="home-intro"]')).toContainText(
    'drveta koprivić starog skoro dva veka',
  );
  expect(
    await page
      .locator('[data-slot="panel"]')
      .first()
      .evaluate((el) => getComputedStyle(el, '::before').backgroundColor),
  ).toBe('rgba(255, 255, 255, 0.5)');
  expect(
    await page
      .locator('[data-component="reservation-banner"] a')
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).not.toBe('rgba(0, 0, 0, 0)');
  const featureAction = page.locator('[data-component="home-feature"] a').first();
  await expect(featureAction).toHaveCSS('border-top-color', 'rgb(21, 60, 58)');
  await expect(featureAction).toHaveCSS('min-height', '60px');
  for (const title of ['HRANA', 'BAR', 'AMBIJENT']) {
    const section = page
      .locator('[data-component="home-feature"]')
      .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator('[data-slot="slide"]')).toHaveCount(3);
    await expect
      .poll(() =>
        section
          .locator('[data-slot="slide"][data-active="true"] img')
          .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
      )
      .toBe(true);
  }
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('link', { name: 'Instagram', exact: true })).toHaveAttribute(
    'href',
    'https://www.instagram.com/petrus_ns/',
  );
  await expect(page.getByRole('link', { name: 'Facebook', exact: true })).toHaveAttribute(
    'href',
    'https://www.facebook.com/petrusgastrobar/',
  );
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath('home-desktop.png'),
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath('home-mobile.png'),
    fullPage: true,
    animations: 'disabled',
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('photo slides autoplay every three seconds without controls and respect reduced motion', async ({
  page,
}) => {
  await page.goto('/sr');
  const photos = page.getByRole('group', { name: 'Specijaliteti restorana Petrus', exact: true });
  await photos.scrollIntoViewIfNeeded();
  await photos.hover();
  await expect(photos.getByRole('button')).toHaveCount(0);
  await expect(photos).toHaveAttribute('data-paused', 'true');
  const slides = photos.locator('[data-slot="slide"]');
  await expect(slides.nth(0)).toHaveAttribute('data-active', 'true');
  await page.mouse.move(0, 0);
  await expect(photos).toHaveAttribute('data-paused', 'false');
  await expect(slides.nth(1)).toHaveAttribute('data-active', 'true', { timeout: 4500 });
  await expect(slides.nth(0)).toHaveAttribute('data-outgoing', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(photos).toHaveAttribute('data-paused', 'true');
  expect(
    await photos
      .locator('[data-slot="image"]')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none');
  await page.waitForTimeout(3200);
  await expect(slides.nth(1)).toHaveAttribute('data-active', 'true');
});

test('all original homepage translations are present', async ({ page }) => {
  for (const [locale, heading] of Object.entries({
    sr: 'HRANA',
    en: 'FOOD',
    hu: 'ÉTEL',
    de: 'SPEISEN',
    ru: 'ЕДА',
  })) {
    await page.goto(`/${locale}`);
    await expect(page.locator('[data-component="home-feature"] h2').first()).toHaveText(heading);
    await expect(page.locator('[data-component="home-intro"] p')).toHaveCount(2);
    await expect(page.locator('[data-component="home-feature"]')).toHaveCount(3);
  }
});

test('reservation parallax avoids fixed backgrounds and respects reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/sr');
  const section = page.locator('[data-component="reservation-banner"]');
  const media = section.locator('[data-slot="media"]');
  const photo = section.locator('img');
  await section.scrollIntoViewIfNeeded();
  await expect(photo).toBeVisible();
  await expect
    .poll(() =>
      photo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  expect(await section.evaluate((element) => getComputedStyle(element).backgroundAttachment)).toBe(
    'scroll',
  );
  expect(await section.evaluate((element) => getComputedStyle(element).backgroundImage)).toBe(
    'none',
  );
  if (await page.evaluate(() => CSS.supports('animation-timeline', 'view()'))) {
    expect(await media.evaluate((element) => getComputedStyle(element).animationName)).toMatch(
      /parallax/i,
    );
    await section.evaluate((element) =>
      scrollTo({
        top: element.getBoundingClientRect().top + scrollY - innerHeight / 2,
        behavior: 'instant',
      }),
    );
    const startTransform = await media.evaluate((element) => getComputedStyle(element).transform);
    // Wait for the scroll timeline to settle before measuring the pinned photo.
    await expect
      .poll(() => photo.evaluate((element) => Math.abs(element.getBoundingClientRect().top)))
      .toBeLessThan(2);
    await section.evaluate((element) =>
      scrollTo({ top: element.getBoundingClientRect().top + scrollY, behavior: 'instant' }),
    );
    await expect
      .poll(() => media.evaluate((element) => getComputedStyle(element).transform))
      .not.toBe(startTransform);
    await expect
      .poll(() => photo.evaluate((element) => Math.abs(element.getBoundingClientRect().top)))
      .toBeLessThan(2);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await media.evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
  expect(await media.evaluate((element) => getComputedStyle(element).transform)).toBe('none');
});

test('hero matches measured source geometry and keeps the ornament visible on short screens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sr');
  for (const viewport of [
    { width: 1440, height: 1000, ornamentTop: 396, ornamentSize: 400 },
    { width: 1920, height: 1080, ornamentTop: 300, ornamentSize: 400 },
    { width: 390, height: 844, ornamentTop: 252.6, ornamentSize: 200 },
  ]) {
    await page.setViewportSize(viewport);
    const hero = await page.locator('[data-component="home-hero"]').boundingBox();
    const ornament = await page
      .locator('[data-component="home-hero"] img[aria-hidden="true"]')
      .boundingBox();
    expect(hero).not.toBeNull();
    expect(ornament).not.toBeNull();
    expect(hero!.height).toBeCloseTo(viewport.height * 0.9, 0);
    expect(ornament!.y - hero!.y).toBeCloseTo(viewport.ornamentTop, 0);
    expect(ornament!.x + ornament!.width / 2).toBeCloseTo(viewport.width / 2, 0);
    expect(ornament!.height).toBe(viewport.ornamentSize);
  }
  await page.setViewportSize({ width: 1024, height: 600 });
  const hero = await page.locator('[data-component="home-hero"]').boundingBox();
  const ornament = await page
    .locator('[data-component="home-hero"] img[aria-hidden="true"]')
    .boundingBox();
  expect(ornament!.y).toBeGreaterThanOrEqual(hero!.y);
  expect(ornament!.y + ornament!.height).toBeLessThanOrEqual(hero!.y + hero!.height);
});
