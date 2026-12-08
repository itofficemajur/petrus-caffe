import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';
import sharp from 'sharp';

const directory = 'migration/source/gallery';
await mkdir(directory, { recursive: true });
await mkdir('public/images/gallery', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext();
try {
  const sources = {
    sr: '/galerija/',
    en: '/en/gallery/',
    hu: '/hu/galeriank/',
    de: '/de/galerie/',
    ru: '/ru/galereja/',
  };
  const translations = await Promise.all(
    Object.entries(sources).map(async ([locale, path]) => {
      const response = await context.request.get(`https://petruscaffe.com${path}`, {
        timeout: 60000,
      });
      if (!response.ok()) {
        throw new Error(`Gallery source unavailable: ${locale}`);
      }
      const html = await response.text();
      await writeFile(`${directory}/${locale}.html`, html);
      const page = await context.newPage();
      const data = await page.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const main = doc.querySelector('[data-elementor-type="wp-page"]');
        const photos = [...main.querySelectorAll('a.e-gallery-item')].map((link) => ({
          source: link.href,
          title: link.getAttribute('data-elementor-lightbox-title'),
          thumbnail: link.querySelector('[data-thumbnail]')?.getAttribute('data-thumbnail'),
        }));
        if (photos.length !== 20) {
          throw new Error('Unexpected source gallery size');
        }

        return {
          title: doc.title,
          description: doc.querySelector('meta[name="description"]')?.content || '',
          heading: main.querySelector('h1,h2')?.textContent.trim(),
          photos,
        };
      }, html);
      await page.close();

      return [locale, data];
    }),
  );
  const snapshots = Object.fromEntries(translations);
  const photos = [];
  for (let start = 0; start < snapshots.sr.photos.length; start += 4) {
    const batch = await Promise.all(
      snapshots.sr.photos.slice(start, start + 4).map(async (photo) => {
        const name = new URL(photo.source).pathname.split('/').pop();
        const response = await context.request.get(photo.source, { timeout: 60000 });
        if (!response.ok() || !response.headers()['content-type']?.startsWith('image/')) {
          throw new Error(`Invalid gallery asset: ${name}`);
        }
        const buffer = await response.body();
        const metadata = await sharp(buffer).metadata();
        await writeFile(`public/images/gallery/${name}`, buffer);

        return {
          ...photo,
          src: `/images/gallery/${name}`,
          width: metadata.width,
          height: metadata.height,
        };
      }),
    );
    photos.push(...batch);
  }
  const copy = Object.fromEntries(
    translations.map(([locale, data]) => [
      locale,
      { title: data.title, description: data.description, heading: data.heading },
    ]),
  );
  await writeFile(
    'src/content/gallery.json',
    JSON.stringify(
      {
        copy,
        photos: photos.map(({ src, title, width, height }) => ({ src, title, width, height })),
      },
      null,
      2,
    ) + '\n',
  );
  await writeFile(
    'migration/gallery-assets.json',
    JSON.stringify({ sources, photos }, null, 2) + '\n',
  );
  for (const id of ['2883', '4044', '2713']) {
    const response = await context.request.get(
      `https://petruscaffe.com/wp-content/uploads/elementor/css/post-${id}.css`,
      { timeout: 45000 },
    );
    if (response.ok()) {
      await writeFile(`${directory}/post-${id}.css`, await response.text());
    }
  }
  console.log('Captured gallery translations and', photos.length, 'original photographs');
} finally {
  await browser.close();
}
