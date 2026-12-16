import { expect, test } from '@playwright/test';

import { localeLabels, routing } from '../src/i18n/routing';

for (const locale of routing.locales) {
  test(`deep dish links and language changes preserve the route, query and hash from ${locale}`, async ({
    page,
  }) => {
    const response = await page.request.get('/sitemap.xml');
    expect(response.ok()).toBeTruthy();
    const xml = await response.text();
    const paths = await page.evaluate((xml) => {
      const document = new DOMParser().parseFromString(xml, 'application/xml');
      const entry = Array.from(document.getElementsByTagName('url')).find((node) => {
        const url = node.getElementsByTagName('loc')[0]?.textContent ?? '';

        return (
          url.includes('/sr/jelovnik/asian-bistro/') &&
          new URL(url).pathname.split('/').length >= 5 &&
          node.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link').length === 5
        );
      });

      return Object.fromEntries(
        Array.from(entry?.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link') ?? []).map(
          (link) => [link.getAttribute('hreflang'), new URL(link.getAttribute('href')!).pathname],
        ),
      );
    }, xml);
    expect(Object.keys(paths)).toHaveLength(5);
    const query = '?utm_source=transfer&filter=one&filter=two';
    const hash = '#dish-photo';
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${paths[locale]}${query}${hash}`);
    await expect(page.locator('[data-component="menu-product-detail"]')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    const target = routing.locales[(routing.locales.indexOf(locale) + 1) % routing.locales.length];
    const language = page
      .locator('header')
      .getByRole('link', { name: localeLabels[target], exact: true });
    await expect(language).toHaveAttribute('href', paths[target]);
    await language.click();
    await expect(page).toHaveURL(
      (url) => url.pathname === paths[target] && url.search === query && url.hash === hash,
    );
    await expect(page.locator('html')).toHaveAttribute('lang', target);
    await expect(page.locator('[data-component="menu-product-detail"]')).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-component="menu-product-detail"]')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
