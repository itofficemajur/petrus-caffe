import { expect, test } from '@playwright/test';

import { siteConfig } from '../src/config/site';

for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  test(`shared layout and 404 in ${locale}`, async ({ page }) => {
    await page.goto(
      `/${locale}/${({ sr: 'kontakt', en: 'contact', hu: 'kapcsolat', de: 'kontakt', ru: 'kontakty' } as Record<string, string>)[locale]}`,
    );
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(
      page.locator('main').getByRole('link', { name: 'petrus@petruscaffe.com' }),
    ).toBeVisible();
    const response = await page.goto(`/${locale}/does-not-exist/nested`);
    expect(response?.status()).toBe(404);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
}

test('mobile drawers, focus restoration, navigation and responsive resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sr');
  const foodTrigger = page.getByRole('button', { name: 'Otvori jelovnik', exact: true });
  const navTrigger = page.getByRole('button', { name: 'Otvori meni', exact: true });
  const foodBox = await foodTrigger.boundingBox();
  const navBox = await navTrigger.boundingBox();
  expect(foodBox!.x).toBeLessThan(100);
  expect(navBox!.x).toBeGreaterThan(280);
  await foodTrigger.click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Jelovnik', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).not.toBeVisible();
  await expect(foodTrigger).toBeFocused();
  await navTrigger.click();
  await expect(drawer.getByRole('heading', { name: 'Navigacija' })).toBeVisible();
  for (let step = 0; step < 16; step++) {
    await page.keyboard.press('Tab');
    expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await drawer.getByRole('link', { name: 'Kontakt', exact: true }).click();
  await expect(page).toHaveURL(/\/sr\/kontakt$/);
  await expect(drawer).not.toBeVisible();
  await navTrigger.click();
  await drawer.getByRole('button', { name: 'Zatvori' }).click();
  await expect(navTrigger).toBeFocused();
  await navTrigger.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(drawer).not.toBeVisible();
});

test('language switch preserves page, query and hash', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/sr/kontakt?from=header#contact');
  await page.getByRole('banner').getByRole('link', { name: 'Русский', exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/kontakty\?from=header#contact$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('main h1')).toHaveText('КОНТАКТ');
});

test('sitemap and robots expose all pages and locale alternates', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
  const xml = await response.text();
  expect(xml.match(/<loc>/g)!.length).toBeGreaterThan(40);
  expect(xml).toContain('hreflang="ru"');
  expect(xml).toContain('/sr/kontakt</loc>');
  expect(xml).not.toMatch(/goods\.php|\?items/);
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const rules = await robots.text();
  expect(rules).toContain('Allow: /');
  expect(rules).not.toMatch(/^Disallow: \/$/m);
  expect(rules).toContain(`Sitemap: ${siteConfig.baseUrl}/sitemap.xml`);
  expect(rules).not.toContain('/wp-sitemap.xml');
  expect(rules).not.toContain('/_next/');
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    expect(new URL(match[1]).origin).toBe(siteConfig.baseUrl);
  }
  const pending = await request.get('/sr/jelovnik');
  expect(await pending.text()).not.toContain('noindex');
});

test('unmatched nonlocalized PHP URL has branded Serbian 404', async ({ page }) => {
  const response = await page.goto('/goods.php?products/detail/original/example');
  expect(response?.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('lang', 'sr');
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  await expect(page.locator('main h1')).toHaveText('Ups! Ta stranica ne može biti pronađena.');
});

test('responsive layout, smooth scrolling and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/sr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
    'smooth',
  );
  const trigger = page.getByRole('button', { name: 'Otvori meni', exact: true });
  expect(
    await trigger.evaluate((element) => getComputedStyle(element).transitionDuration),
  ).toContain('0.3s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
    'auto',
  );
});

for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
  test(`responsive widths in ${locale}`, async ({ page }) => {
    await page.goto(
      `/${locale}/${({ sr: 'kontakt', en: 'contact', hu: 'kapcsolat', de: 'kontakt', ru: 'kontakty' } as Record<string, string>)[locale]}`,
    );
    for (const width of [320, 768, 1200, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${locale} at ${width}px`,
      ).toBe(true);
    }
  });
}

test('desktop and mobile reference captures', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/sr/missing-reference');
  await page.screenshot({ path: testInfo.outputPath('desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath('mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Otvori meni', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('mobile-drawer.png'), animations: 'disabled' });
  expect(errors).toEqual([]);
});

test('root always opens Serbian regardless of browser language or old cookie', async ({
  request,
}) => {
  for (const language of ['ru-RU', 'en-US', 'hu-HU', 'de-DE', 'fr-FR']) {
    const response = await request.get('/', {
      headers: { 'Accept-Language': language, Cookie: 'NEXT_LOCALE=ru' },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, response.url()).pathname).toBe('/sr');
    expect(response.headers()['set-cookie'] ?? '').not.toContain('NEXT_LOCALE');
  }
});

test('homepage SEO title is localized in every language', async ({ page }) => {
  const titles = {
    sr: 'Restoran Autentičnosti i Modernih Ukusa | Petrus',
    en: 'Restaurant Authenticity and Modern Flavors | Petrus',
    hu: 'Étterem – Autentikusság és modern ízek | Petrus',
    de: 'Restaurant – Authentizität und moderne Aromen | Petrus',
    ru: 'Ресторан — Аутентичность и современные вкусы | Petrus',
  };
  for (const [locale, title] of Object.entries(titles)) {
    await page.goto(`/${locale}`);
    await expect(page).toHaveTitle(title);
  }
});

test('mobile artwork keeps full icon squares and hover styling only applies on desktop', async ({
  page,
}) => {
  await page.goto('/sr');
  const header = page.getByRole('banner');
  const brand = header.getByRole('link', { name: 'Petrus Caffe Gallery Bar' });
  for (const width of [390, 768, 1000]) {
    await page.setViewportSize({ width, height: 900 });
    await page.mouse.move(0, 400);
    const before = await brand.evaluate((element) => getComputedStyle(element).opacity);
    await brand.hover();
    await expect
      .poll(() => brand.evaluate((element) => getComputedStyle(element).opacity))
      .toBe(before);
    for (const label of ['Otvori jelovnik', 'Otvori meni']) {
      const trigger = header.getByRole('button', { name: label, exact: true });
      const art = trigger.locator('img');
      const crop = await art.locator('..').boundingBox();
      expect(crop).not.toBeNull();
      expect(crop!.height / crop!.width).toBeGreaterThan(0.93);
      expect(crop!.height / crop!.width).toBeLessThan(0.95);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await brand.hover();
  await expect
    .poll(() => brand.evaluate((element) => getComputedStyle(element).opacity))
    .toBe('0.8');
});
