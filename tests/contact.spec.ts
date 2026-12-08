import { expect, test } from '@playwright/test';

import content from '../src/content/contact.json';

for (const locale of ['sr', 'en', 'hu', 'de', 'ru'] as const) {
  test(`contact source content, map and responsive layout in ${locale}`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://www.google.com/maps/embed**', (route) => route.abort());
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    const response = await page.goto(
      `/${locale}/${({ sr: 'kontakt', en: 'contact', hu: 'kapcsolat', de: 'kontakt', ru: 'kontakty' } as Record<string, string>)[locale]}`,
    );
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(content[locale].title);
    const main = page.locator('[data-component="contact-page"]');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(content[locale].headings[0]);
    for (const heading of content[locale].headings.slice(1)) {
      await expect(main.getByRole('heading', { name: heading, exact: true })).toHaveCount(1);
    }
    for (const paragraph of content[locale].paragraphs) {
      await expect(main).toContainText(paragraph);
    }
    await expect(main.locator('iframe')).toHaveAttribute('src', content[locale].map);
    await expect(main.locator('iframe')).toHaveAttribute('title', /.+/);
    await expect(main.locator('iframe')).toHaveCSS('height', '500px');
    for (const [name, href] of Object.entries({
      Instagram: 'https://www.instagram.com/petrus_ns/',
      Facebook: 'https://www.facebook.com/petrusgastrobar/',
    })) {
      const link = main.getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    await expect(main.locator('form')).toHaveCount(0);
    await expect(main.locator('[data-component="reservation-banner"]')).toHaveCount(1);
    await expect(main.locator('a[href="mailto:petrus@petruscaffe.com"]')).toHaveCount(1);
    await expect(main.locator('img').first()).toHaveAttribute('src', /BAR-HP-1/);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    if (locale === 'sr') {
      await main.locator('[data-component="reservation-banner"]').scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          main
            .locator('[data-component="reservation-banner"] img')
            .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
        )
        .toBe(true);
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({
          path: testInfo.outputPath(`contact-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        });
      }
    }
    expect(errors).toEqual([]);
  });
}
