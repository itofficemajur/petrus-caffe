import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/breakfast';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const html = await readFile(`${directory}/sr.html`, 'utf8');
  const reference = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const main = doc.querySelector('[data-elementor-type="wp-page"]');
    const widgets = [...main.querySelectorAll('.elementor-widget')].map((e) => ({
      id: e.dataset.id,
      type: e.dataset.widget_type,
      text: e.textContent.trim(),
      image: e.querySelector('img')?.getAttribute('src'),
    }));
    const styles = [...doc.querySelectorAll('link[rel="stylesheet"]')].map((e) => e.href);
    doc.querySelectorAll('script,iframe,object,embed').forEach((e) => e.remove());
    doc
      .querySelectorAll('*')
      .forEach((e) =>
        [...e.attributes]
          .filter((a) => a.name.startsWith('on'))
          .forEach((a) => e.removeAttribute(a.name)),
      );

    return { widgets, styles, html: doc.documentElement.outerHTML };
  }, html);
  await writeFile(
    `${directory}/reference.json`,
    JSON.stringify({ widgets: reference.widgets, styles: reference.styles }, null, 2),
  );
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script') {
      await route.abort();

      return;
    }
    await route.continue();
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.setContent(reference.html, { waitUntil: 'networkidle', timeout: 90000 });
  await page.addStyleTag({ content: '.elementor-invisible{visibility:visible!important}' });
  await page.screenshot({ path: `${directory}/desktop.png`, fullPage: true });
  const measurements = await page.locator('[data-elementor-type="wp-page"]').evaluate((main) =>
    [...main.querySelectorAll('.elementor-section,.elementor-column,.elementor-widget')].map(
      (e) => {
        const s = getComputedStyle(e),
          b = e.getBoundingClientRect();

        return {
          id: e.dataset.id,
          type: e.dataset.widget_type,
          text: e.textContent.trim().slice(0, 90),
          x: b.x,
          y: b.y,
          width: b.width,
          height: b.height,
          font: s.font,
          fontSize: s.fontSize,
          padding: s.padding,
          margin: s.margin,
          background: s.backgroundImage,
        };
      },
    ),
  );
  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${directory}/mobile.png`, fullPage: true });
  console.log('Captured script-free breakfast references.');
} finally {
  await browser.close();
}
