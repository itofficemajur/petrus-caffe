import { expect, test } from '@playwright/test';

import gallery from '../src/content/gallery.json';
import { getPhotoDescription } from '../src/content/photo-metadata';
import { routing } from '../src/i18n/routing';
import { mapMenu } from '../src/lib/menu/map-menu';

const galleryPaths = {
  sr: 'galerija',
  en: 'gallery',
  hu: 'galeria',
  de: 'galerie',
  ru: 'galereya',
};
const contactPaths = {
  sr: 'kontakt',
  en: 'contact',
  hu: 'kapcsolat',
  de: 'kontakt',
  ru: 'kontakty',
};

for (const locale of routing.locales) {
  test(`gallery photographs remain discoverable and accessible in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 400 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto(`/${locale}/${galleryPaths[locale]}`);
    expect(response?.status()).toBe(200);
    const grid = page.locator('[data-component="gallery-grid"]');
    const thumbnails = grid.locator('button');
    await expect(thumbnails).toHaveCount(20);
    await expect(grid.locator('img')).toHaveCount(9);
    for (let index = 0; index < gallery.photos.length; index += 1) {
      const thumbnail = thumbnails.nth(index);
      await thumbnail.scrollIntoViewIfNeeded();
      await expect(thumbnail.locator('img')).toHaveAttribute(
        'alt',
        getPhotoDescription(gallery.photos[index].src, locale),
      );
    }
    const alts = await grid
      .locator('img')
      .evaluateAll((images) => images.map((image) => image.getAttribute('alt')));
    expect(new Set(alts).size).toBe(20);
    await thumbnails.last().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('img')).toHaveAttribute(
      'alt',
      getPhotoDescription(gallery.photos.at(-1)!.src, locale),
    );
    await page.keyboard.press('ArrowLeft');
    await expect(dialog.locator('img')).toHaveAttribute(
      'alt',
      getPhotoDescription(gallery.photos.at(-2)!.src, locale),
    );
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(thumbnails.last()).toBeFocused();
    const sitemap = await page.request.get('/sitemap.xml');
    expect(sitemap.ok()).toBeTruthy();
    const xml = await sitemap.text();
    const imagePaths = await page.evaluate(
      ({ xml, path }) => {
        const document = new DOMParser().parseFromString(xml, 'application/xml');
        const entry = Array.from(document.getElementsByTagName('url')).find((entry) => {
          const location = entry.getElementsByTagName('loc')[0]?.textContent;

          return location && new URL(location).pathname === path;
        });

        return Array.from(
          entry?.getElementsByTagNameNS('http://www.google.com/schemas/sitemap-image/1.1', 'loc') ??
            [],
        ).map((image) => new URL(image.textContent!).pathname);
      },
      { xml, path: `/${locale}/${galleryPaths[locale]}` },
    );
    expect(imagePaths).toEqual(gallery.photos.map((photo) => photo.src));
  });

  test(`page sharing images and localized descriptions agree in ${locale}`, async ({ page }) => {
    const routes = [
      [`/${locale}`, '/images/home/petrus-slider-homepage-scaled-1.webp'],
      [`/${locale}/bar`, '/images/home/BAR-HP-1.webp'],
      [`/${locale}/${galleryPaths[locale]}`, '/images/home/AMBIJENT-HP-2.webp'],
      [`/${locale}/${contactPaths[locale]}`, '/images/home/BAR-HP-1.webp'],
    ];
    for (const [path, image] of routes) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      const description = page.locator('meta[name="description"]');
      await expect(description).toHaveCount(1);
      const copy = await description.getAttribute('content');
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
        'content',
        copy!,
      );
      await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
        'content',
        copy!,
      );
      const ogImage = page.locator('meta[property="og:image"]');
      await expect(ogImage).toHaveCount(1);
      const url = await ogImage.getAttribute('content');
      expect(new URL(url!).pathname).toBe(image);
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', url!);
      const alt = await page.locator('meta[property="og:image:alt"]').getAttribute('content');
      expect(alt?.length).toBeGreaterThan(10);
      await expect(page.locator('meta[name="twitter:image:alt"]')).toHaveAttribute('content', alt!);
      await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
        'content',
        /^(1500|2560)$/,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(5);
      if (path.endsWith('/bar') || path === `/${locale}`) {
        const photos = page.locator('[data-component="photo-slideshow"] img');
        expect(await photos.count()).toBeGreaterThan(0);
        const rendered = await photos.evaluateAll((images) =>
          images.map((image) => ({
            src: image.getAttribute('src'),
            alt: image.getAttribute('alt'),
            loading: image.getAttribute('loading'),
          })),
        );
        for (const photo of rendered) {
          const src = new URL(photo.src!, 'http://localhost:3102');
          const original = src.searchParams.get('url')!;
          expect(photo.alt).toBe(getPhotoDescription(original, locale));
          expect(photo.loading).toBe('lazy');
        }
      }
    }
  });
}

test('menu mapping retains distinct photo descriptions without language fallback', () => {
  const localized = (value: unknown) => ({ sr: value });
  const reference = (id: string) => ({ sys: { id } });
  const entry = (id: string, type: string, fields: Record<string, unknown>) => ({
    sys: { id, contentType: reference(type) },
    fields: Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key, localized(value)]),
    ),
  });
  const result = mapMenu({
    total: 1,
    items: [entry('menu', 'menu', { groups: [reference('category')] })],
    includes: {
      Entry: [
        entry('category', 'category', {
          active: true,
          slug: 'food',
          titleSR: 'Hrana',
          menuItems: [reference('dish')],
        }),
        entry('dish', 'product', {
          active: true,
          titleSR: 'Jelo',
          slugSR: 'jelo',
          image: reference('photo'),
          imageAltSR: 'Opis fotografije jela',
          imageAltEN: 'Description of the photographed dish',
        }),
      ],
      Asset: [
        {
          sys: { id: 'photo' },
          fields: {
            title: localized('Unlocalized asset title'),
            file: localized({
              url: '//images.ctfassets.net/space/photo.jpg',
              details: { image: { width: 1500, height: 1000 } },
            }),
          },
        },
      ],
    },
  });
  expect(result.status).toBe('ready');
  const image = result.groups[0].items[0].image;
  expect(image?.alts?.sr).toBe('Opis fotografije jela');
  expect(image?.alts?.en).toBe('Description of the photographed dish');
  expect(image?.alts?.hu as string | undefined).toBeUndefined();
});

test('idle homepage never fetches photographs belonging only to other pages', async ({ page }) => {
  const images = new Set<string>();
  page.on('request', (request) => {
    if (request.resourceType() === 'image') {
      const url = new URL(request.url());
      images.add(url.searchParams.get('url') || url.pathname);
    }
  });
  const response = await page.goto('/sr', { waitUntil: 'load' });
  expect(response?.status()).toBe(200);
  await page.waitForTimeout(15000);
  expect(images.size).toBeGreaterThan(0);
  for (const image of images) {
    expect(image).not.toMatch(/ctfassets|\/images\/(bar|gallery|contact|breakfast)\//);
  }
  const html = await response!.text();
  expect(html).not.toContain('images.ctfassets.net');
  const rsc = await page.request.get('/sr', { headers: { RSC: '1' } });
  expect(rsc.status()).toBe(200);
  expect(await rsc.text()).not.toContain('"kind":"product"');
});
