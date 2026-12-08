import { expect, test } from '@playwright/test';

import content from '../src/content/privacy.json';

const slugs = {
  sr: 'politika-privatnosti',
  en: 'privacy-policy',
  hu: 'adatvedelmi-tajekoztato',
  de: 'datenschutz',
  ru: 'politika-konfidentsialnosti',
};

for (const locale of ['sr', 'en', 'hu', 'de', 'ru'] as const) {
  test(`privacy preserves source text and translated navigation in ${locale}`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 1000 });
    const response = await page.goto(`/${locale}/${slugs[locale]}`);
    expect(response?.status()).toBe(200);
    const policy = page.locator('[data-component="privacy-page"]');
    await expect(policy.getByRole('heading', { level: 1 })).toHaveText(
      content[locale].blocks[0].text,
    );
    for (const block of content[locale].blocks.slice(1)) {
      if (block.type === 'list') {
        for (const spans of block.items) {
          await expect(
            policy
              .getByRole('listitem')
              .filter({ hasText: spans.map((span) => span.text).join('') }),
          ).toHaveCount(1);
        }
      } else {
        await expect(policy).toContainText(block.spans.map((span) => span.text).join(''));
      }
    }
    await expect(policy.locator('article section')).toHaveCount(7);
    const contents = policy.getByRole('navigation');
    await expect(contents.getByRole('link')).toHaveCount(7);
    await contents.getByRole('link').last().click();
    await expect(page).toHaveURL(/#privacy-section-7$/);
    await expect(policy.locator('#privacy-section-7')).toBeInViewport();
    await expect(
      policy.getByRole('link', { name: 'petrus@petruscaffe.com', exact: true }),
    ).toHaveAttribute('href', 'mailto:petrus@petruscaffe.com');
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: /priv|dat|конф/i }),
    ).toHaveAttribute('href', `/${locale}/${slugs[locale]}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${locale} at ${width}`,
      ).toBe(true);
    }
    if (locale === 'sr') {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath('privacy-desktop.png'), fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: testInfo.outputPath('privacy-mobile.png'), fullPage: true });
    }
    expect(errors).toEqual([]);
  });
}
