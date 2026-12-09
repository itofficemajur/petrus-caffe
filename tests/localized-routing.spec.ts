import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { siteConfig } from '../src/config/site';
import { pagePaths } from '../src/i18n/pathnames';
import { routing } from '../src/i18n/routing';

const pages = {
  sr: [
    '',
    'jelovnik',
    'bar',
    'galerija',
    'kontakt',
    'poruci',
    'politika-privatnosti',
    'rezervacije',
  ],
  en: ['', 'menu', 'bar', 'gallery', 'contact', 'order', 'privacy-policy', 'reservations'],
  hu: [
    '',
    'etlap',
    'bar',
    'galeria',
    'kapcsolat',
    'rendeles',
    'adatvedelmi-tajekoztato',
    'asztalfoglalas',
  ],
  de: [
    '',
    'speisekarte',
    'bar',
    'galerie',
    'kontakt',
    'bestellen',
    'datenschutz',
    'reservierungen',
  ],
  ru: [
    '',
    'menyu',
    'bar',
    'galereya',
    'kontakty',
    'zakaz',
    'politika-konfidentsialnosti',
    'bronirovanie',
  ],
};

const publicPaths = Object.entries(pages).flatMap(([locale, slugs]) =>
  slugs.map((slug) => `/${locale}${slug ? `/${slug}` : ''}`),
);

test('every public page is prerendered in every locale before the first visit', async () => {
  const manifest = JSON.parse(await readFile('.next/prerender-manifest.json', 'utf8')) as {
    routes: Record<string, { initialRevalidateSeconds: number | false; initialStatus?: number }>;
  };

  for (const locale of routing.locales) {
    for (const path of pagePaths) {
      // next-intl rewrites translated URLs to these internal prerendered paths.
      const internalPath = `/${locale}${path === '/' ? '' : path}`;
      const entry = manifest.routes[internalPath];
      expect(entry, `${internalPath} must be built ahead of requests`).toBeDefined();
      expect(entry.initialStatus ?? 200, internalPath).toBe(200);
      expect(entry.initialRevalidateSeconds, internalPath).toBe(3600);
    }
  }
});

test('sitemap includes static pages and localized menu entries with canonical and hreflang', async ({
  request,
}) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  expect(locations).toEqual(expect.arrayContaining(publicPaths));
  expect(locations.length).toBeGreaterThan(publicPaths.length);
  expect(new Set(locations).size).toBe(locations.length);
  for (const [locale, base] of Object.entries({
    sr: 'jelovnik',
    en: 'menu',
    hu: 'etlap',
    de: 'speisekarte',
    ru: 'menyu',
  })) {
    expect(locations).toContain(`/${locale}/${base}/mesa`);
    expect(locations).toContain(`/${locale}/${base}/mesa/bela-mesa`);
    expect(locations.some((path) => path.startsWith(`/${locale}/${base}/mesa/bela-mesa/`))).toBe(
      true,
    );
  }
  await Promise.all(
    publicPaths.map(async (path) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html, path).toContain(`rel="canonical" href="${siteConfig.baseUrl}${path}"`);
      expect(html, path).not.toContain('noindex');
      const locale = path.split('/')[1] as keyof typeof pages;
      const index = pages[locale].findIndex(
        (slug) => path === `/${locale}${slug ? `/${slug}` : ''}`,
      );
      for (const [language, slugs] of Object.entries(pages)) {
        const alternate = `/${language}${slugs[index] ? `/${slugs[index]}` : ''}`;
        expect(html, `${path} alternate ${language}`).toContain(
          `hrefLang="${language}" href="${siteConfig.baseUrl}${alternate}"`,
        );
        expect(xml).toContain(`hreflang="${language}" href="${siteConfig.baseUrl}${alternate}"`);
      }
    }),
  );
});

test('language switch translates privacy URL and preserves repeated query parameters and hash', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/privacy-policy?tag=one&tag=two#details');
  for (const [label, path] of [
    ['Deutsch', '/de/datenschutz'],
    ['Magyar', '/hu/adatvedelmi-tajekoztato'],
    ['Русский', '/ru/politika-konfidentsialnosti'],
    ['Srpski', '/sr/politika-privatnosti'],
    ['English', '/en/privacy-policy'],
  ]) {
    const link = page.getByRole('banner').getByRole('link', { name: label, exact: true });
    await expect(link).toHaveAttribute('href', path);
    await link.click();
    await expect(page).toHaveURL(`http://localhost:3102${path}?tag=one&tag=two#details`);
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Gallery', exact: true }),
  ).toHaveAttribute('href', '/en/gallery');
});
