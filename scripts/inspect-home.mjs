import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const response = await page.goto('https://petruscaffe.com/', {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  });
  console.log('Source HTTP', response?.status());
  if (!response || response.status() !== 200) {
    throw new Error('Source home is unavailable');
  }
  await writeFile(directory + '/home.html', await response.text());
  await page.waitForTimeout(1500);
  for (let y = 0; y < (await page.locator('body').evaluate((el) => el.scrollHeight)); y += 800) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(1000);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: directory + '/original-desktop.png', fullPage: true });
  const data = await page.evaluate(() => ({
    resources: performance.getEntriesByType('resource').map((e) => e.name),
    links: Array.from(document.querySelectorAll('a'))
      .map((a) => ({ text: a.textContent.trim(), href: a.href }))
      .filter((a) => a.text),
    elements: Array.from(
      document.querySelectorAll(
        '[data-element_type="section"], [data-widget_type="slides.default"],h2,p,.elementor-icon svg',
      ),
    ).map((e) => {
      const c = getComputedStyle(e),
        r = e.getBoundingClientRect();

      return {
        id: e.getAttribute('data-id'),
        tag: e.tagName,
        text: e.textContent.trim().slice(0, 180),
        rect: { x: r.x, y: r.y + scrollY, width: r.width, height: r.height },
        background: c.backgroundImage,
        color: c.color,
        font: c.fontFamily,
        fontSize: c.fontSize,
        lineHeight: c.lineHeight,
        padding: c.padding,
        animation: c.animationName,
        settings: e.getAttribute('data-settings'),
      };
    }),
    backgrounds: Array.from(document.querySelectorAll('*')).flatMap((e) => {
      const c = getComputedStyle(e),
        r = e.getBoundingClientRect();

      return c.backgroundImage !== 'none' && r.width > 0
        ? [{ class: e.className, background: c.backgroundImage, width: r.width, height: r.height }]
        : [];
    }),
    svgs: Array.from(document.querySelectorAll('.elementor-icon svg')).map((e) => e.outerHTML),
    styles: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((e) => e.href),
  }));
  await writeFile(directory + '/inspection.json', JSON.stringify(data, null, 2));
  console.log('Backgrounds', JSON.stringify(data.backgrounds));
  console.log(
    'Typography',
    JSON.stringify(
      data.elements
        .filter((e) => e.tag === 'H2' || e.tag === 'P')
        .map((e) => ({
          text: e.text.slice(0, 60),
          font: e.font,
          fontSize: e.fontSize,
          lineHeight: e.lineHeight,
        })),
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(700);
  await page.screenshot({ path: directory + '/original-mobile.png', fullPage: true });
  await writeFile(
    directory + '/mobile-inspection.json',
    JSON.stringify(
      await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '[data-element_type="section"], [data-widget_type="slides.default"], h2',
          ),
        ).map((e) => {
          const r = e.getBoundingClientRect();

          return {
            id: e.getAttribute('data-id'),
            text: e.textContent.trim().slice(0, 90),
            x: r.x,
            y: r.y + scrollY,
            width: r.width,
            height: r.height,
          };
        }),
      ),
      null,
      2,
    ),
  );
  await Promise.all(
    ['en', 'hu', 'de', 'ru'].map(async (locale) => {
      const result = await page.request.get(`https://petruscaffe.com/${locale}/`, {
        timeout: 30000,
      });
      if (!result.ok()) {
        throw new Error(`Source locale ${locale}: ${result.status()}`);
      }
      await writeFile(`${directory}/home-${locale}.html`, await result.text());
    }),
  );
  console.log('Captured five source locales and responsive references.');
} finally {
  await browser.close();
}
