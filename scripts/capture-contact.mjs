import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const sources = {
  sr: '/kontakt/',
  en: '/en/contact/',
  hu: '/hu/kapcsolatba/',
  de: '/de/kontakt/',
  ru: '/ru/kontakt/',
};
const directory = 'migration/source/contact';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext();
try {
  const snapshots = await Promise.all(
    Object.entries(sources).map(async ([locale, path]) => {
      const html = await (
        await context.request.get(`https://petruscaffe.com${path}`, { timeout: 45000 })
      ).text();
      await writeFile(`${directory}/${locale}.html`, html);
      const page = await browser.newPage();
      const data = await page.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const main = doc.querySelector('[data-elementor-type="wp-page"]');
        if (!main) {
          throw new Error('Contact content missing');
        }

        return {
          title: doc.title,
          description: doc.querySelector('meta[name="description"]')?.content || '',
          headings: [...main.querySelectorAll('h1,h2,h3')].map((e) => e.textContent.trim()),
          paragraphs: [...main.querySelectorAll('.elementor-widget-text-editor p')]
            .map((e) => e.textContent.trim())
            .filter(Boolean),
          map: main.querySelector('iframe')?.src,
          forms: main.querySelectorAll('form').length,
        };
      }, html);
      await page.close();
      console.log(locale, data.headings, data.paragraphs.length);

      return [locale, data];
    }),
  );
  await writeFile(
    'src/content/contact.json',
    JSON.stringify(Object.fromEntries(snapshots), null, 2) + '\n',
  );
  const response = await context.request.get(
    'https://petruscaffe.com/wp-content/uploads/elementor/css/post-3898.css',
  );
  const css = await response.text();
  await writeFile(`${directory}/original.css`, css);
  const urls = [
    ...new Set([...css.matchAll(/https:\/\/[^\s"')]+\.(?:webp|jpg|png)/g)].map((m) => m[0])),
  ];
  await mkdir('public/images/contact', { recursive: true });
  for (const url of urls) {
    const response = await context.request.get(url);
    if (!response.ok()) {
      throw new Error(`Asset unavailable: ${url}`);
    }
    await writeFile(
      `public/images/contact/${new URL(url).pathname.split('/').pop()}`,
      await response.body(),
    );
  }
  await writeFile(
    'migration/contact-assets.json',
    JSON.stringify({ sources, assets: urls, forms: 'No forms in source snapshot' }, null, 2) + '\n',
  );
} finally {
  await browser.close();
}
