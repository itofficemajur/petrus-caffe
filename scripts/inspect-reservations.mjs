import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/reservations';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto('https://petruscaffe.com/rezervacije/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await writeFile(`${directory}/sr.html`, await page.content());
  await page.waitForTimeout(1800);
  for (let y = 0; y < (await page.locator('body').evaluate((el) => el.scrollHeight)); y += 700) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1000);
  const inspection = await page.evaluate(() => {
    const main = document.querySelector('[data-elementor-type="wp-page"]');
    const inspect = (el) => {
      const s = getComputedStyle(el),
        r = el.getBoundingClientRect();

      return {
        tag: el.tagName,
        id: el.dataset.id,
        text: el.textContent.trim(),
        class: el.className,
        x: r.x,
        y: r.y + scrollY,
        width: r.width,
        height: r.height,
        padding: s.padding,
        margin: s.margin,
        font: s.fontFamily,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        lineHeight: s.lineHeight,
        letterSpacing: s.letterSpacing,
        color: s.color,
        background: s.background,
        align: s.textAlign,
        display: s.display,
      };
    };

    return {
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content,
      languages: [...document.querySelectorAll('link[hreflang]')].map((el) => ({
        locale: el.hreflang,
        url: el.href,
      })),
      styles: [...document.querySelectorAll('link[rel="stylesheet"]')].map((el) => el.href),
      main: main?.outerHTML,
      elements: main
        ? [
            ...main.querySelectorAll(
              'section,.elementor-column,.elementor-widget-container,h1,h2,h3,p,a,form,input,select,textarea,button,iframe,img',
            ),
          ].map(inspect)
        : [],
      frames: [...document.querySelectorAll('iframe')].map((el) => el.src),
    };
  });
  await writeFile(`${directory}/inspection.json`, JSON.stringify(inspection, null, 2));
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${directory}/original-desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${directory}/original-mobile.png`, fullPage: true });
  for (const url of inspection.styles.filter((url) =>
    url.includes('/uploads/elementor/css/post-'),
  )) {
    const result = await page.request.get(url);
    await writeFile(`${directory}/${new URL(url).pathname.split('/').pop()}`, await result.text());
  }
  console.log(
    JSON.stringify(
      {
        ...inspection,
        main: undefined,
        elements: inspection.elements.filter((el) => !el.class?.includes('widget-container')),
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
