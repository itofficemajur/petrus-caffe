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

test('deep route language links are server-rendered without a global path index', async ({
  request,
}) => {
  const sitemap = await request.get('/sitemap.xml');
  const xml = await sitemap.text();
  const entry = xml.split('<url>').find((part) => {
    const url = part.match(/<loc>([^<]+)<\/loc>/)?.[1];

    return (
      url?.includes('/sr/jelovnik/asian-bistro/') && new URL(url).pathname.split('/').length >= 5
    );
  });
  expect(entry).toBeTruthy();
  const source = new URL(entry!.match(/<loc>([^<]+)<\/loc>/)![1]).pathname;
  const paths = [...entry!.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
  expect(paths).toHaveLength(5);
  const response = await request.get(source);
  expect(response.status()).toBe(200);
  // Suspense language links may be streamed after the closing header tag.
  const html = await response.text();
  for (const match of paths) {
    expect(html).toContain(`href="${new URL(match[2]).pathname}"`);
  }
  const homepage = await request.get('/sr', { headers: { RSC: '1' } });
  const homePayload = await homepage.text();
  expect(homePayload).not.toContain('"translations":');
  expect(homePayload).not.toContain('"sourcePath":');
  expect(homePayload).not.toContain(source.split('/').at(-1)!);
  const deep = await request.get(source, { headers: { RSC: '1' } });
  expect(await deep.text()).toContain(`"sourcePath":"${source.split('/').slice(3).join('/')}"`);
});
