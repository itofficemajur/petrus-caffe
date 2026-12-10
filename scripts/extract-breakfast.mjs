import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/breakfast';
await mkdir('public/images/breakfast', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const original = await readFile(`${directory}/sr.html`, 'utf8');
  const sources = await page.evaluate(
    (html) =>
      [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('link[hreflang]')]
        .filter((e) => ['sr', 'en', 'hu', 'de', 'ru'].includes(e.hreflang))
        .map((e) => ({ locale: e.hreflang, url: e.href })),
    original,
  );
  const snapshots = {};
  const assets = new Map();
  for (const { locale, url } of sources) {
    const response = locale === 'sr' ? null : await context.request.get(url, { timeout: 60000 });
    if (response && !response.ok()) {
      throw new Error(`Breakfast source ${locale}: ${response.status()}`);
    }
    const html = response ? await response.text() : original;
    await writeFile(`${directory}/${locale}.html`, html);
    snapshots[locale] = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const root = doc.querySelector('[data-elementor-type="wp-page"]');
      if (!root) {
        throw new Error('Breakfast content unavailable');
      }
      const widget = (id) => root.querySelector(`[data-id="${id}"]`);
      const text = (id) => widget(id)?.textContent.trim() || '';
      const list = (id) =>
        [...widget(id).querySelectorAll('.elementor-price-list-item')].map((e) => ({
          title: e.querySelector('.elementor-price-list-title').textContent.trim(),
          price: e.querySelector('.elementor-price-list-price').textContent.trim(),
          description:
            e.querySelector('.elementor-price-list-description')?.textContent.trim() || '',
        }));
      const feature = (id) =>
        [...widget(id).querySelectorAll('[data-elementor-type="loop-item"]')].map((e) => {
          const headings = [...e.querySelectorAll('.elementor-heading-title')].map((x) =>
            x.textContent.trim(),
          );
          const img = e.querySelector('img');

          return {
            title: headings[0],
            price: headings.slice(1).join(' '),
            description: e.querySelector('.elementor-widget-text-editor')?.textContent.trim() || '',
            image: img?.getAttribute('src') || '',
            alt: img?.getAttribute('alt') || headings[0],
          };
        });
      const omelette = widget('592d1f1');

      return {
        title: doc.title,
        description: doc.querySelector('meta[name="description"]')?.content || '',
        heading: text('d281e6a'),
        notice: text('ca59a57'),
        omelette: {
          title: omelette.querySelector('h2,h3')?.textContent.trim() || '',
          paragraphs: [...omelette.querySelectorAll('p')].map((e) => e.textContent.trim()),
        },
        additionsTitle: text('91ae430'),
        additions: [
          ['ebc6810', 'b8126d7'],
          ['1ac16e0', '92f2545'],
          ['fe00ed7', 'd89ce1e'],
        ].map(([heading, id]) => ({ title: text(heading), items: list(id) })),
        features: feature('de29336'),
        dishes: list('053c709'),
        sandwiches: { title: text('01a3b30'), notice: text('e20df30'), items: list('a6bc342') },
        sweet: { title: text('be08731'), notice: text('9b1517a'), features: feature('0335588') },
      };
    }, html);
    for (const item of [...snapshots[locale].features, ...snapshots[locale].sweet.features]) {
      if (item.image) {
        const url = item.image;
        const filename = decodeURIComponent(new URL(url).pathname.split('/').pop());
        assets.set(url, filename);
        item.image = `/images/breakfast/${filename}`;
      }
    }
    console.log(`Captured ${locale} breakfast content.`);
  }
  const svg = await page.evaluate(
    (html) =>
      new DOMParser().parseFromString(html, 'text/html').querySelector('[data-id="d83f490"] svg')
        ?.outerHTML,
    original,
  );
  if (svg) {
    await writeFile('public/images/breakfast/breakfast-ornament.svg', svg);
  }
  await Promise.all(
    [...assets].map(async ([url, filename]) => {
      const r = await context.request.get(url, { timeout: 60000 });
      if (!r.ok()) {
        throw Error(`Image ${r.status()}`);
      }
      await writeFile(`public/images/breakfast/${filename}`, await r.body());
    }),
  );
  await writeFile(`${directory}/content.json`, JSON.stringify(snapshots, null, 2) + '\n');
  for (const data of Object.values(snapshots)) {
    for (const key of ['features', 'dishes', 'title', 'description']) {
      delete data[key];
    }
    delete data.sandwiches.items;
    delete data.sweet.features;
  }
  await writeFile('src/content/breakfast.json', JSON.stringify(snapshots, null, 2) + '\n');
  await writeFile(
    'migration/breakfast-assets.json',
    JSON.stringify(
      {
        sources,
        assets: [...assets].map(([url, filename]) => ({
          url,
          path: `public/images/breakfast/${filename}`,
        })),
        note: 'Explicit original-page migration snapshot. Only the explicitly authorized egg dish, additions and original section labels are rendered from the snapshot. Other dishes and prices remain in Contentful.',
      },
      null,
      2,
    ) + '\n',
  );
} finally {
  await browser.close();
}
