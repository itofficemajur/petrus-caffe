import { expect, test } from '@playwright/test';

import gallery from '../src/content/gallery.json';
import messages from '../src/messages/en.json';

const paths = { sr: 'galerija', en: 'gallery', hu: 'galeria', de: 'galerie', ru: 'galereya' };

for (const [locale, slug] of Object.entries(paths)) {
  test(`gallery source layout and original media in ${locale}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    const remoteMedia: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (request.url().includes('petruscaffe.com/wp-content')) {
        remoteMedia.push(request.url());
      }
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    const response = await page.goto(`/${locale}/${slug}`);
    expect(response?.status()).toBe(200);
    const copy = gallery.copy[locale as keyof typeof gallery.copy];
    await expect(page).toHaveTitle(copy.title);
    const section = page.locator('[data-component="gallery-page"]');
    await expect(section.getByRole('heading', { level: 1 })).toHaveText(copy.heading);
    const grid = page.locator('[data-component="gallery-grid"]');
    await expect(grid.getByRole('button')).toHaveCount(20);
    await expect
      .poll(() => grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length))
      .toBe(3);
    for (const [index, photo] of gallery.photos.entries()) {
      if (index >= 9) {
        break;
      }
      await expect(grid.locator('img').nth(index)).toHaveAttribute(
        'src',
        new RegExp(encodeURIComponent(photo.src).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      );
    }
    if (locale === 'sr') {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        for (
          let y = 0;
          y < (await page.locator('body').evaluate((el) => el.scrollHeight));
          y += 700
        ) {
          await page.evaluate((y) => scrollTo(0, y), y);
          await page.waitForTimeout(80);
        }
        await expect
          .poll(() =>
            grid
              .locator('img')
              .evaluateAll((images) =>
                images.every(
                  (image) =>
                    (image as HTMLImageElement).complete &&
                    (image as HTMLImageElement).naturalWidth > 0,
                ),
              ),
          )
          .toBe(true);
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({
          path: testInfo.outputPath(`gallery-${width}.png`),
          fullPage: true,
        });
      }
    }
    for (const [width, columns] of [
      [390, 1],
      [768, 2],
      [1440, 3],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
      ).toBe(columns);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    expect(remoteMedia).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('gallery lightbox supports keyboard, zoom, sharing, focus restoration and mobile swipe', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/en/gallery');
  const first = page.getByRole('button', { name: 'Open photo 1', exact: true });
  await first.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: messages.Gallery.close, exact: true }),
  ).toBeFocused();
  await expect(dialog.getByText('1 / 20', { exact: true })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByText('20 / 20', { exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('1 / 20', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: messages.Gallery.next, exact: true }).click();
  await expect(dialog.getByText('2 / 20', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: messages.Gallery.zoomIn, exact: true }).click();
  await expect(
    dialog.getByRole('button', { name: messages.Gallery.zoomOut, exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: messages.Gallery.zoomOut, exact: true }).click();
  await dialog.getByRole('button', { name: messages.Gallery.share, exact: true }).click();
  await expect(
    dialog.getByRole('link', { name: messages.Gallery.download, exact: true }),
  ).toHaveAttribute('href', gallery.photos[1].src);
  await expect(
    dialog.getByRole('link', { name: messages.Gallery.download, exact: true }),
  ).toHaveAttribute('download');
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(first).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await first.click();
  await dialog.evaluate((element) => {
    const start = new Touch({ identifier: 1, target: element, clientX: 300, clientY: 300 });
    const end = new Touch({ identifier: 1, target: element, clientX: 80, clientY: 302 });
    element.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [start] }));
    element.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [end] }));
  });
  await expect(dialog.getByText('2 / 20', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: messages.Gallery.close, exact: true }).click();
  await expect(first).toBeFocused();
});

test('desktop footer matches measured original typography and column proportions', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.goto('/sr/galerija');
  await page.evaluate(() => document.fonts.ready);
  const footer = page.getByRole('contentinfo');
  await footer.scrollIntoViewIfNeeded();
  await expect(footer.getByRole('heading', { name: 'Kontakt', exact: true })).toHaveCSS(
    'font-size',
    '18px',
  );
  await expect(footer.getByRole('link', { name: 'petrus@petruscaffe.com', exact: true })).toHaveCSS(
    'font-size',
    '14px',
  );
  await expect(footer.getByText('08:00 – 00:00', { exact: true })).toHaveCSS('font-size', '15px');
  await expect(footer.getByRole('link', { name: 'Jelovnik', exact: true })).toHaveCSS(
    'font-size',
    '14.4px',
  );
  const logo = await footer
    .getByRole('img', { name: 'Petrus Caffe Gallery Bar', exact: true })
    .boundingBox();
  expect(logo?.x).toBeCloseTo(119.656, 0);
  expect(logo?.width).toBeCloseTo(341.188, 0);
  const contact = await footer.getByRole('heading', { name: 'Kontakt', exact: true }).boundingBox();
  expect(contact?.x).toBeCloseTo(523.5, 0);
  expect(logo?.y).toBeCloseTo(contact!.y, 0);
  await page.screenshot({ path: testInfo.outputPath('footer-1920.png') });
});

test('gallery eagerly loads nine photos and reveals later rows on intersection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/gallery');
  const grid = page.locator('[data-component="gallery-grid"]');
  await expect(grid.locator('img')).toHaveCount(9);
  await expect
    .poll(() =>
      grid
        .locator('img')
        .evaluateAll((images) =>
          images.every(
            (image) =>
              (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    )
    .toBe(true);
  const nextRow = grid.getByRole('button').nth(9);
  await expect(nextRow.locator('img')).toHaveCount(0);
  await nextRow.scrollIntoViewIfNeeded();
  for (const index of [9, 10, 11]) {
    const thumbnail = grid.getByRole('button').nth(index);
    await expect(thumbnail.locator('img')).toHaveCount(1);
    await expect(thumbnail).toHaveAttribute('data-visible', 'true');
    await expect(thumbnail).toHaveAttribute('data-loaded', 'true');
    await expect(thumbnail).toHaveCSS('opacity', '1');
  }
  await expect(grid.getByRole('button').nth(15).locator('img')).toHaveCount(0);
  expect(
    await nextRow.evaluate((element) => getComputedStyle(element, '::after').transitionDuration),
  ).toBe('0.5s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(nextRow).toHaveCSS('transform', 'none');
  expect(
    await nextRow.evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration)),
  ).toBeLessThan(0.001);
});
