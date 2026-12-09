import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/bar';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext();
try {
  const response = await context.request.get('https://petruscaffe.com/bar/', { timeout: 60000 });
  if (!response.ok()) {
    throw new Error('Bar source unavailable');
  }
  const html = await response.text();
  await writeFile(`${directory}/sr.html`, html);
  const page = await context.newPage();
  const parsed = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const main = doc.querySelector('[data-elementor-type="wp-page"]');
    const data = {
      title: doc.title,
      description: doc.querySelector('meta[name="description"]')?.content,
      translations: [...doc.querySelectorAll('link[hreflang]')].map((e) => ({
        language: e.hreflang,
        url: e.href,
      })),
      headings: [...main.querySelectorAll('h1,h2,h3')].map((e) => e.textContent.trim()),
      paragraphs: [...main.querySelectorAll('.elementor-widget-text-editor p')]
        .slice(0, 6)
        .map((e) => e.textContent.trim()),
      stylesheets: [...doc.querySelectorAll('link[rel="stylesheet"]')].map((e) => e.href),
    };
    // Captured WordPress scripts and inline handlers are never executed.
    doc.querySelectorAll('script,iframe,object,embed').forEach((e) => e.remove());
    doc
      .querySelectorAll('*')
      .forEach((e) =>
        [...e.attributes]
          .filter((a) => a.name.startsWith('on'))
          .forEach((a) => e.removeAttribute(a.name)),
      );

    return { data, sanitized: doc.documentElement.outerHTML };
  }, html);
  const snapshots = JSON.parse(await readFile('src/content/bar.json', 'utf8'));
  for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
    const source =
      locale === 'sr'
        ? 'https://petruscaffe.com/bar/'
        : parsed.data.translations.find((item) => item.language.startsWith(locale))?.url;
    if (!source) {
      console.log(`Keeping existing original Bar intro for unavailable source locale: ${locale}`);
      continue;
    }
    const translation =
      locale === 'sr' ? html : await (await context.request.get(source, { timeout: 60000 })).text();
    await writeFile(`${directory}/${locale}.html`, translation);
    snapshots[locale] = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const main = doc.querySelector('[data-elementor-type="wp-page"]');
      const firstHeading = main.querySelector('h1,h2');
      const paragraphs = [...main.querySelectorAll('.elementor-widget-text-editor p')]
        .filter((e) => firstHeading.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING)
        .map((e) => e.textContent.trim())
        .filter(Boolean);

      return {
        title: doc.title,
        description: doc.querySelector('meta[name="description"]')?.content ?? '',
        intro: paragraphs,
      };
    }, translation);
  }
  await writeFile('src/content/bar.json', JSON.stringify(snapshots, null, 2) + '\n');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.setContent(parsed.sanitized, { waitUntil: 'networkidle', timeout: 60000 });
  const measurements = await page.evaluate(() => {
    const main = document.querySelector('[data-elementor-type="wp-page"]');

    return [
      ...main.querySelectorAll(
        '.elementor-section,h1,h2,.elementor-price-list-title,.elementor-price-list-price,.elementor-price-list-description',
      ),
    ].map((e) => {
      const style = getComputedStyle(e);
      const box = e.getBoundingClientRect();

      return {
        tag: e.tagName,
        text: e.matches('h1,h2') ? e.textContent.trim() : undefined,
        width: box.width,
        height: box.height,
        top: box.top,
        backgroundImage: style.backgroundImage,
        background: style.backgroundColor,
        color: style.color,
        fontSize: style.fontSize,
        fontFamily: style.fontFamily,
        padding: style.padding,
        columns: style.columnCount,
      };
    });
  });
  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2) + '\n');
  await page.screenshot({ path: `${directory}/desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${directory}/mobile.png`, fullPage: true });
  for (const url of parsed.data.stylesheets.filter((url) => /post-\d+\.css/.test(url))) {
    await writeFile(
      `${directory}/${new URL(url).pathname.split('/').pop()}`,
      await (await context.request.get(url)).text(),
    );
  }
  await writeFile(`${directory}/reference.json`, JSON.stringify(parsed.data, null, 2) + '\n');
  console.log('Captured Bar reference, original translations and script-free visual measurements.');
} finally {
  await browser.close();
}
