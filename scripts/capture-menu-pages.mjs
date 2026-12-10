import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/menu';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const seedResponse = await context.request.get('https://petruscaffe.com/jelovnik/supe-i-corbe/', {
    timeout: 60000,
  });
  if (!seedResponse.ok()) {
    throw new Error(`Menu source unavailable: ${seedResponse.status()}`);
  }
  const seed = await seedResponse.text();
  const links = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const navigation =
      doc.querySelector('[data-elementor-id="13959"]') ||
      doc.querySelector('[data-elementor-id="3848"]');

    return [
      ...new Map(
        [...navigation.querySelectorAll('a[href]')].map((link) => [
          link.href,
          { url: link.href, title: link.textContent.trim() },
        ]),
      ).values(),
    ].filter((link) => link.url.startsWith('https://petruscaffe.com/jelovnik/'));
  }, seed);
  const references = [];
  for (let offset = 0; offset < links.length; offset += 3) {
    const batch = await Promise.all(
      links.slice(offset, offset + 3).map(async ({ url, title }) => {
        const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1);
        const response = await context.request.get(url, { timeout: 60000 });
        if (!response.ok()) {
          return { url, slug, title, status: response.status() };
        }
        const html = await response.text();
        await writeFile(`${directory}/${slug}.html`, html);

        return { url, slug, title, html };
      }),
    );
    for (const result of batch) {
      if (!result.html) {
        references.push(result);
        continue;
      }
      const data = await page.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const main = doc.querySelector('[data-elementor-type="wp-page"]');
        if (!main) {
          return { error: 'Missing page content' };
        }
        const clean = (element) => {
          const clone = element.cloneNode(true);
          clone.querySelectorAll('style,script').forEach((e) => e.remove());

          return clone.textContent.replace(/\s+/g, ' ').trim();
        };
        const widgets = [...main.querySelectorAll('.elementor-widget')]
          .filter((e) => !e.closest('[data-elementor-type="loop-item"]'))
          .map((e) => ({
            id: e.dataset.id,
            type: e.dataset.widget_type,
            text: clean(e),
            items: [...e.querySelectorAll('.elementor-price-list-item')].map((item) => ({
              title: item.querySelector('.elementor-price-list-title')?.textContent.trim(),
              description: item
                .querySelector('.elementor-price-list-description')
                ?.textContent.trim(),
              price: item.querySelector('.elementor-price-list-price')?.textContent.trim(),
            })),
            features: [...e.querySelectorAll('[data-elementor-type="loop-item"]')].map((item) => ({
              title: item.querySelector('.elementor-heading-title')?.textContent.trim(),
              description: item.querySelector('.elementor-widget-text-editor')?.textContent.trim(),
              image: item.querySelector('img')?.getAttribute('src'),
              template: item.getAttribute('data-elementor-id'),
            })),
          }));

        return {
          title: doc.title,
          headings: [...main.querySelectorAll('h1,h2,h3')].map((e) => clean(e)),
          widgets,
          styles: [...doc.querySelectorAll('link[rel="stylesheet"]')].map((e) => e.href),
          translations: [...doc.querySelectorAll('link[hreflang]')].map((e) => ({
            locale: e.hreflang,
            url: e.href,
          })),
        };
      }, result.html);
      delete result.html;
      references.push({ ...result, ...data });
      console.log(`Captured ${result.slug}.`);
    }
  }
  await writeFile(`${directory}/reference.json`, JSON.stringify(references, null, 2) + '\n');
  const cssUrls = [...new Set(references.flatMap((r) => r.styles || []))].filter((url) =>
    /post-\d+\.css/.test(url),
  );
  await Promise.all(
    cssUrls.map(async (url) => {
      const filename = new URL(url).pathname.split('/').pop();
      const response = await context.request.get(url, { timeout: 60000 });
      if (response.ok()) {
        await writeFile(`${directory}/${filename}`, await response.text());
      }
    }),
  );
  // Inspect sanitized reference documents; original scripts and product photographs are blocked.
  await page.route('**/*', async (route) => {
    if (['script', 'image', 'media'].includes(route.request().resourceType())) {
      await route.abort();
    } else {
      await route.continue();
    }
  });
  for (const slug of ['supe-i-corbe', 'starteri', 'prilozi', 'palacinke']) {
    const html = await readFile(`${directory}/${slug}.html`, 'utf8').catch(() => null);
    if (!html) {
      continue;
    }
    const sanitized = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('script,iframe,object,embed').forEach((e) => e.remove());
      doc
        .querySelectorAll('*')
        .forEach((e) =>
          [...e.attributes]
            .filter((a) => a.name.startsWith('on'))
            .forEach((a) => e.removeAttribute(a.name)),
        );

      return doc.documentElement.outerHTML;
    }, html);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.setContent(sanitized, { waitUntil: 'networkidle', timeout: 90000 });
    await page.addStyleTag({ content: '.elementor-invisible{visibility:visible!important}' });
    await page.screenshot({ path: `${directory}/${slug}-desktop.png`, fullPage: true });
    const measurements = await page.locator('[data-elementor-type="wp-page"]').evaluate((main) =>
      [
        ...main.querySelectorAll(
          '.elementor-heading-title,.elementor-price-list-title,.elementor-price-list-description,.elementor-price-list-price,.elementor-widget,.e-con',
        ),
      ].map((e) => {
        const s = getComputedStyle(e),
          b = e.getBoundingClientRect();

        return {
          id: e.dataset.id,
          type: e.dataset.widget_type,
          text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 100),
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          font: s.font,
          padding: s.padding,
          margin: s.margin,
          display: s.display,
        };
      }),
    );
    await writeFile(
      `${directory}/${slug}-measurements.json`,
      JSON.stringify(measurements, null, 2) + '\n',
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${directory}/${slug}-mobile.png`, fullPage: true });
  }
} finally {
  await browser.close();
}
