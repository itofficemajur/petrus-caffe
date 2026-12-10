import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/menu-sync/source';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const references = JSON.parse(await readFile('migration/source/menu/reference.json', 'utf8'));
  const results = [];
  for (const reference of references) {
    if (!reference.slug || reference.status) {
      continue;
    }
    const html = await readFile(`migration/source/menu/${reference.slug}.html`, 'utf8');
    const parsed = await extract(html);
    results.push({ slug: reference.slug, source: reference.url, ...parsed });
  }
  await writeFile(`${directory}/sr.json`, JSON.stringify(results, null, 2) + '\n');
  if (process.argv.includes('--translations') || process.argv.includes('--from-files')) {
    const tasks = results.flatMap((group) =>
      group.translations.map((translation) => ({ slug: group.slug, ...translation })),
    );
    const translated = { en: [], de: [], hu: [], ru: [] };
    for (let offset = 0; offset < tasks.length; offset += 3) {
      const responses = await Promise.all(
        tasks.slice(offset, offset + 3).map(async (task) => {
          if (process.argv.includes('--from-files')) {
            return {
              ...task,
              html: await readFile(`${directory}/html/${task.locale}/${task.slug}.html`, 'utf8'),
            };
          }
          const response = await context.request.get(task.url, { timeout: 60000 });
          if (!response.ok()) {
            throw new Error(`Translation source unavailable: ${task.url} (${response.status()})`);
          }
          const html = await response.text();
          await mkdir(`${directory}/html/${task.locale}`, { recursive: true });
          await writeFile(`${directory}/html/${task.locale}/${task.slug}.html`, html);

          return { ...task, html };
        }),
      );
      for (const response of responses) {
        translated[response.locale].push({
          slug: response.slug,
          source: response.url,
          ...(await extract(response.html)),
        });
      }
      for (const [locale, groups] of Object.entries(translated)) {
        await writeFile(`${directory}/${locale}.json`, JSON.stringify(groups, null, 2) + '\n');
      }
      console.log(
        `Captured ${Math.min(offset + 3, tasks.length)}/${tasks.length} original menu translations.`,
      );
    }
  }
  console.log(
    JSON.stringify(
      results.map((result) => ({
        slug: result.slug,
        loops: result.products.filter((p) => p.kind === 'feature').length,
        lists: result.products.filter((p) => p.kind === 'list').length,
        manual: result.products
          .filter((p) => p.kind === 'manual')
          .map((p) => ({ title: p.title, price: p.price, image: p.image })),
        headings: result.headings,
      })),
      null,
      2,
    ),
  );

  async function extract(html) {
    return page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const main = doc.querySelector('[data-elementor-type="wp-page"]');
      if (!main) {
        throw new Error('Source page content missing');
      }
      const clean = (node) => {
        if (!node) {
          return '';
        }
        const clone = node.cloneNode(true);
        clone.querySelectorAll('style,script').forEach((e) => e.remove());
        clone.querySelectorAll('br').forEach((e) => e.replaceWith('\n'));

        return clone.textContent.replace(/[\t\r\n ]+/g, ' ').trim();
      };
      const image = (node) => {
        const img = node.querySelector('img');
        if (!img) {
          return null;
        }
        const link = img.closest('a')?.getAttribute('href');
        const src =
          link && /\.(webp|jpe?g|png)(?:\?.*)?$/i.test(link) ? link : img.getAttribute('src');

        return src ? { url: src, alt: img.getAttribute('alt') || '' } : null;
      };
      const order = new Map(
        [...main.querySelectorAll('*')].map((element, index) => [element, index]),
      );
      const products = [];
      for (const item of main.querySelectorAll('[data-elementor-type="loop-item"]')) {
        const id = [...item.classList]
          .find((name) => /^e-loop-item-\d+$/.test(name))
          ?.replace('e-loop-item-', '');
        const headings = [...item.querySelectorAll('.elementor-heading-title')].map(clean);
        const title = headings[0];
        const price = headings.slice(1).find((value) => /\d/.test(value)) || '';
        if (!title) {
          continue;
        }
        const widget = item.closest('.elementor-widget-loop-grid');
        products.push({
          order: order.get(item),
          key: `post-${id}`,
          kind: 'feature',
          postId: id,
          widgetId: widget?.dataset.id,
          title,
          description: clean(item.querySelector('.elementor-widget-text-editor')),
          price,
          image: image(item),
        });
      }
      for (const item of main.querySelectorAll('.elementor-price-list-item')) {
        const widget = item.closest('.elementor-widget');
        const title = clean(item.querySelector('.elementor-price-list-title'));
        products.push({
          order: order.get(item),
          key: `list-${widget?.dataset.id}-${[...widget.querySelectorAll('.elementor-price-list-item')].indexOf(item)}`,
          kind: 'list',
          widgetId: widget?.dataset.id,
          title,
          description: clean(item.querySelector('.elementor-price-list-description')),
          price: clean(item.querySelector('.elementor-price-list-price')),
          image: image(item),
        });
      }
      for (const heading of main.querySelectorAll('h3')) {
        if (heading.closest('[data-elementor-type="loop-item"],.elementor-price-list-item')) {
          continue;
        }
        let container = heading.closest(
          '[data-element_type="container"],.elementor-widget-text-editor',
        );
        while (container && container !== main) {
          const text = clean(container);
          if (/\d\s*RSD/.test(text) && container.querySelectorAll('h3').length === 1) {
            break;
          }
          container = container.parentElement?.closest('[data-element_type="container"],section');
        }
        if (!container || container === main || !/\d\s*RSD/.test(clean(container))) {
          continue;
        }
        let parent = container.parentElement;
        while (
          parent &&
          parent !== main &&
          parent.querySelectorAll('h3').length === 1 &&
          !image(container)
        ) {
          if (image(parent)) {
            container = parent;
            break;
          }
          parent = parent.parentElement;
        }
        const title = clean(heading);
        if (['Povrće:', 'Delikatese:', 'Sireve:'].includes(title)) {
          continue;
        }
        const description = [...container.querySelectorAll('.elementor-widget-text-editor')]
          .map(clean)
          .filter((value) => !/^\d[\d.,/]*\s*RSD$/.test(value))
          .join('\n\n');
        const price = clean(container).match(/(\d[\d.,/]*(?:\s*\/\s*\d[\d.,]*)?)\s*RSD/)?.[1] || '';
        products.push({
          order: order.get(heading),
          key: `manual-${heading.closest('[data-id]')?.dataset.id}`,
          kind: 'manual',
          widgetId: heading.closest('[data-id]')?.dataset.id,
          title,
          description,
          price,
          image: image(container),
          context: clean(container).slice(0, 500),
        });
      }
      const weekend = main.querySelector('[data-id="2e24443"]');
      if (weekend) {
        const following = [];
        let sibling = weekend.nextElementSibling;
        while (sibling && following.length < 2) {
          if (sibling.matches('.elementor-widget-text-editor')) {
            following.push(clean(sibling));
          }
          sibling = sibling.nextElementSibling;
        }
        const description = following.join('\n\n');
        products.push({
          order: order.get(weekend),
          key: 'weekend-special',
          kind: 'notice',
          title: clean(weekend),
          description,
          price: description.match(/(\d+)\s*RSD/)?.[1] || '',
          image: null,
        });
      }
      const egg = main.querySelector('[data-id="592d1f1"]');
      if (egg) {
        products.push({
          order: order.get(egg),
          key: 'egg-dish',
          kind: 'manual',
          title: clean(egg.querySelector('h2')),
          description: clean(egg.querySelector('p')),
          price: clean(egg).match(/(\d+)\s*RSD/)?.[1] || '',
          image: null,
        });
      }
      for (const widget of main.querySelectorAll('.elementor-widget-theme-post-title')) {
        if (widget.closest('[data-elementor-type="loop-item"]')) {
          continue;
        }
        const anchor = widget.querySelector('a[href*="raspberry"]');
        if (!anchor) {
          continue;
        }
        const article = widget.closest('article');
        if (!article || products.some((product) => product.key === 'raspberry-pancake')) {
          continue;
        }
        const text = clean(article);
        products.push({
          order: order.get(widget),
          key: 'raspberry-pancake',
          kind: 'feature',
          widgetId: widget.dataset.id,
          title: clean(anchor),
          description: clean(article.querySelector('.elementor-widget-theme-post-excerpt')),
          price:
            text.match(/(\d+)\s*RSD/)?.[1] ||
            clean(
              article.querySelector(
                '.premium-dual-header-first-header,.premium-pricing-price-value',
              ),
            ),
          image: image(article),
        });
      }
      const artisan = main.querySelector('[data-id="7e43cf9"]');
      if (artisan) {
        products.push({
          order: order.get(artisan),
          key: 'artisan-cakes',
          kind: 'notice',
          title: clean(main.querySelector('[data-id="00db8a2"]')),
          description: clean(artisan),
          price: clean(artisan).match(/(\d+)\s*RSD/)?.[1] || '',
          image: image(main.querySelector('[data-id="0c66f22"]') || artisan.parentElement),
        });
      }
      const manualImages = [...main.querySelectorAll('.elementor-widget-image')]
        .filter((widget) => !widget.closest('[data-elementor-type="loop-item"]'))
        .map((widget) => ({
          order: order.get(widget),
          id: widget.dataset.id,
          image: image(widget),
          context: clean(widget.parentElement).slice(0, 300),
        }));
      const artisanProduct = products.find((product) => product.key === 'artisan-cakes');
      if (artisanProduct) {
        const photo = [...main.querySelectorAll('img')].find((img) =>
          (img.getAttribute('src') || '').includes('ZANATSKE_TORTE'),
        );
        if (photo) {
          artisanProduct.image = image(photo.parentElement);
        }
      }
      products.sort((a, b) => a.order - b.order);
      const headings = [...main.querySelectorAll('h1,h2')]
        .filter((e) => !e.closest('[data-elementor-type="loop-item"]'))
        .map((e) => ({ title: clean(e), widgetId: e.closest('[data-id]')?.dataset.id }));
      const translations = [...doc.querySelectorAll('link[hreflang]')]
        .filter((e) => ['en', 'de', 'hu', 'ru'].includes(e.hreflang))
        .map((e) => ({ locale: e.hreflang, url: e.href }));

      return {
        products,
        headings,
        translations,
        manualImages,
        notes: [...main.querySelectorAll('.elementor-widget-text-editor')]
          .filter((widget) => !widget.closest('[data-elementor-type="loop-item"],article'))
          .map((widget) => ({
            widgetId: widget.dataset.id,
            text: clean(widget),
            order: order.get(widget),
          })),
      };
    }, html);
  }
} finally {
  await browser.close();
}
